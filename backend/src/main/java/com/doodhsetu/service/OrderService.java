package com.doodhsetu.service;

import com.doodhsetu.api.Dto.*;
import com.doodhsetu.api.Mapper;
import com.doodhsetu.config.Errors;
import com.doodhsetu.domain.*;
import com.doodhsetu.domain.Enums.OrderStatus;
import com.doodhsetu.notify.NotificationService;
import com.doodhsetu.repo.OrderRequestRepository;
import com.doodhsetu.repo.ProductRepository;
import com.doodhsetu.repo.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/** One-time / next-day order requests. Provider must confirm availability. */
@Service
public class OrderService {

    private final OrderRequestRepository orders;
    private final ProductRepository products;
    private final UserRepository users;
    private final ProviderService providerService;
    private final AvailabilityService availability;
    private final DeliveryService deliveries;
    private final NotificationService notify;
    private final Clock clock;

    public OrderService(OrderRequestRepository orders, ProductRepository products, UserRepository users,
                        ProviderService providerService, AvailabilityService availability,
                        DeliveryService deliveries, NotificationService notify, Clock clock) {
        this.orders = orders;
        this.products = products;
        this.users = users;
        this.providerService = providerService;
        this.availability = availability;
        this.deliveries = deliveries;
        this.notify = notify;
        this.clock = clock;
    }

    @Transactional
    public OrderDto create(Long customerId, OrderCreate r) {
        User customer = users.findById(customerId).orElseThrow(() -> Errors.notFound("User"));
        Product product = products.findById(r.productId()).orElseThrow(() -> Errors.notFound("Product"));
        Provider provider = product.getProvider();
        if (!product.isActive() || !provider.isActive()) throw Errors.bad("Product is not available");
        if (provider.getUser().getId().equals(customerId)) throw Errors.bad("Cannot order your own product");

        SubscriptionService.checkSlot(provider, r.slot());
        SubscriptionService.checkDistance(provider, r.latitude(), r.longitude(), customer);

        LocalDate today = LocalDate.now(clock);
        LocalDate tomorrow = today.plusDays(1);
        if (r.deliveryDate().isBefore(tomorrow)) {
            throw Errors.bad("Orders must be placed at least 1 day in advance");
        }
        if (r.deliveryDate().equals(tomorrow) && provider.getOrderCutoffTime() != null
                && LocalTime.now(clock).isAfter(provider.getOrderCutoffTime())) {
            throw Errors.bad("Cutoff time (" + provider.getOrderCutoffTime() + ") for tomorrow has passed. Choose a later date.");
        }

        OrderRequest o = new OrderRequest();
        o.setCustomer(customer);
        o.setProvider(provider);
        o.setProduct(product);
        o.setQuantity(r.quantity());
        o.setDeliveryDate(r.deliveryDate());
        o.setSlot(r.slot());
        o.setPaymentMode(r.paymentMode());
        o.setUnitPrice(product.getPricePerUnit());
        o.setAmount(product.getPricePerUnit().multiply(r.quantity()).setScale(2, RoundingMode.HALF_UP));
        o.setDeliveryAddress(r.deliveryAddress() != null ? r.deliveryAddress() : customer.getAddress());
        o.setLatitude(r.latitude() != null ? r.latitude() : customer.getLatitude());
        o.setLongitude(r.longitude() != null ? r.longitude() : customer.getLongitude());
        o.setNote(r.note());
        o.setStatus(OrderStatus.REQUESTED);
        orders.save(o);

        notify.notify(provider.getUser(), "ORDER_REQUESTED", product.getName(),
                r.quantity().stripTrailingZeros().toPlainString(), r.deliveryDate(), SubscriptionService.nameOf(customer));
        return Mapper.order(o);
    }

    @Transactional(readOnly = true)
    public List<OrderDto> mine(Long customerId) {
        return orders.findByCustomerIdOrderByCreatedAtDesc(customerId).stream().map(Mapper::order).toList();
    }

    @Transactional
    public OrderDto cancel(Long customerId, Long id) {
        OrderRequest o = orders.findById(id).orElseThrow(() -> Errors.notFound("Order"));
        if (!o.getCustomer().getId().equals(customerId)) throw Errors.forbidden("Not your order");
        if (o.getStatus() == OrderStatus.DELIVERED || o.getStatus() == OrderStatus.CANCELLED)
            throw Errors.bad("Order cannot be cancelled");
        if (!o.getDeliveryDate().isAfter(LocalDate.now(clock)))
            throw Errors.bad("Cannot cancel on the day of delivery");
        o.setStatus(OrderStatus.CANCELLED);
        return Mapper.order(orders.save(o));
    }

    @Transactional(readOnly = true)
    public List<OrderDto> forProvider(Long providerUserId) {
        Provider p = providerService.mine(providerUserId);
        return orders.findByProviderIdOrderByDeliveryDateDescCreatedAtDesc(p.getId()).stream().map(Mapper::order).toList();
    }

    @Transactional
    public OrderDto confirm(Long providerUserId, Long id, DecisionRequest r) {
        OrderRequest o = ownedByProvider(providerUserId, id);
        if (o.getStatus() != OrderStatus.REQUESTED) throw Errors.bad("Order is not awaiting confirmation");
        BigDecimal free = availability.available(o.getProduct(), o.getDeliveryDate());
        if (free.compareTo(o.getQuantity()) < 0) {
            throw Errors.conflict("Only " + free.stripTrailingZeros().toPlainString() + " left for " + o.getDeliveryDate()
                    + ". Increase daily capacity or reject.");
        }
        o.setStatus(OrderStatus.CONFIRMED);
        o.setProviderNote(r == null ? null : r.note());
        orders.save(o);
        deliveries.createForOrder(o);

        notify.notify(o.getCustomer(), "ORDER_STATUS", o.getProduct().getName(), o.getDeliveryDate(),
                "CONFIRMED", o.getProvider().getFarmName());
        return Mapper.order(o);
    }

    @Transactional
    public OrderDto reject(Long providerUserId, Long id, DecisionRequest r) {
        OrderRequest o = ownedByProvider(providerUserId, id);
        if (o.getStatus() != OrderStatus.REQUESTED) throw Errors.bad("Order is not awaiting confirmation");
        o.setStatus(OrderStatus.REJECTED);
        o.setProviderNote(r == null ? null : r.note());
        orders.save(o);

        notify.notify(o.getCustomer(), "ORDER_STATUS", o.getProduct().getName(), o.getDeliveryDate(),
                "REJECTED (not available)", o.getProvider().getFarmName());
        return Mapper.order(o);
    }

    private OrderRequest ownedByProvider(Long providerUserId, Long id) {
        OrderRequest o = orders.findById(id).orElseThrow(() -> Errors.notFound("Order"));
        if (!o.getProvider().getUser().getId().equals(providerUserId)) throw Errors.forbidden("Not your order");
        return o;
    }
}
