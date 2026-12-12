"use client";

import React, { createContext, useContext, useState } from "react";
import { Language } from "./types";

const dict: Record<Language, Record<string, string>> = {
  EN: {
    brand: "GavranSetu",
    tagline: "Fresh milk & farm products from local dairies near you",
    findNearMe: "Use My GPS Location",
    searchPlaceholder: "Search farm, cow milk, ghee, eggs, chicken...",
    nearbyProviders: "Nearby Milk & Farm Providers",
    all: "All",
    login: "Login",
    logout: "Logout",
    customerPanel: "My Orders & Khata",
    providerPanel: "Provider Panel",
    adminPanel: "Admin",
    delivers: "Delivers to you",
    outsideRadius: "Outside delivery area",
    verified: "Verified",
    viewFarm: "View Products & Plans",
    subscribe: "Start Plan",
    orderTomorrow: "Order for Tomorrow",
    startingAt: "From",
  },
  HI: {
    brand: "गावरानसेतु",
    tagline: "आपके पास के डेयरी और फार्म से ताज़ा दूध और उत्पाद",
    findNearMe: "मेरी GPS लोकेशन लें",
    searchPlaceholder: "फार्म, गाय का दूध, घी, अंडे, चिकन खोजें...",
    nearbyProviders: "आपके पास के दूध व फार्म विक्रेता",
    all: "सभी",
    login: "लॉगिन",
    logout: "लॉगआउट",
    customerPanel: "मेरे ऑर्डर और खाता",
    providerPanel: "विक्रेता पैनल",
    adminPanel: "एडमिन",
    delivers: "आपके पते पर डिलीवरी",
    outsideRadius: "डिलीवरी क्षेत्र से बाहर",
    verified: "सत्यापित",
    viewFarm: "उत्पाद और प्लान देखें",
    subscribe: "प्लान शुरू करें",
    orderTomorrow: "कल के लिए ऑर्डर करें",
    startingAt: "शुरुआत",
  },
  MR: {
    brand: "गावरानसेतु",
    tagline: "तुमच्या जवळच्या गोशाळा व फार्ममधून ताजे दूध आणि उत्पादने",
    findNearMe: "माझे GPS लोकेशन घ्या",
    searchPlaceholder: "फार्म, गाईचे दूध, तूप, अंडी, चिकन शोधा...",
    nearbyProviders: "जवळचे दूध व फार्म विक्रेते",
    all: "सर्व",
    login: "लॉगिन",
    logout: "लॉगआउट",
    customerPanel: "माझ्या ऑर्डर्स व खाते",
    providerPanel: "विक्रेता पॅनेल",
    adminPanel: "अॅडमिन",
    delivers: "तुमच्या पत्त्यावर डिलिव्हरी",
    outsideRadius: "डिलिव्हरी क्षेत्राबाहेर",
    verified: "पडताळणीकृत",
    viewFarm: "उत्पादने व प्लॅन पहा",
    subscribe: "प्लॅन सुरू करा",
    orderTomorrow: "उद्यासाठी ऑर्डर करा",
    startingAt: "सुरुवात",
  },
};

interface I18nCtx {
  lang: Language;
  setLang: (l: Language) => void;
  t: (key: string) => string;
}

const Ctx = createContext<I18nCtx>({
  lang: "EN",
  setLang: () => {},
  t: (k) => k,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Language>("EN");
  const t = (key: string) => dict[lang][key] ?? dict.EN[key] ?? key;
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
