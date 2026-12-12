package com.doodhsetu.api;

import com.doodhsetu.config.Errors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/uploads")
public class UploadController {

    private static final Set<String> ALLOWED = Set.of("image/jpeg", "image/png", "image/webp", "image/jpg");
    private static final long MAX_BYTES = 5 * 1024 * 1024;

    @Value("${app.upload-dir:uploads}")
    private String uploadDir;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> upload(@RequestPart("file") MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) throw Errors.bad("Please choose an image file");
        if (file.getSize() > MAX_BYTES) throw Errors.bad("Image must be under 5 MB");
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED.contains(contentType.toLowerCase())) {
            throw Errors.bad("Only JPG, PNG, and WebP images are allowed");
        }
        String ext = switch (contentType.toLowerCase()) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
        Path dir = Path.of(uploadDir).toAbsolutePath();
        Files.createDirectories(dir);
        String name = UUID.randomUUID().toString().replace("-", "") + ext;
        file.transferTo(dir.resolve(name));
        return Map.of("url", "/uploads/" + name);
    }
}
