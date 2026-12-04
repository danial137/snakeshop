export const dictionaries = {
  en: {
    nav: {
      theme: "Toggle theme",
      lang: "Change language",
      login: "Log in",
      signUp: "Sign up",
      signOut: "Sign Out",
      case: "Create Case",
    },
    home: {
      heroBefore: "Your Image on a ",
      heroHighlight: "Custom",
      heroAfter: " Phone Case",
      introBefore: "Capture your favorite memories with your own ",
      introHighlight: "one-of-one",
      introAfter:
        " phone case. SnakeShop allows you to protect your memories, not just your phone case",
      features: [
        "High-quality, durable material",
        "5 year print guarantee",
        "Modern iPhone models supported",
      ],
      count: "1.250",
      customers: "happy customers",
      reviews: {
        titleBefore: "What Our ",
        titleHighlight: "customers",
        titleAfter: " say",
        review1Before:
          '"The case study is a great example of how to use the product. It shows how to use the product in a real-world scenario and how to get the most out of it. The case study is ',
        review1Highlight: "the image is super clear",
        review1After:
          ', on the case I had before,the image started fading into yellow-ish color after a couple week love it "',
        user1: "Jonathan",
        review2Before:
          '"I usually keep my phone together with my keys in my pocket and that led to some pretty heavy scratchmarks on all of my last phone cases. This one, besides a barely noticeable scratch on the corner,',
        review2Highlight: "looks brand new after about half a year",
        review2After: '."',
        user2: "Sarah",
      },
      upload: {
        before: "upload your photo and get ",
        highlight: "your own case",
        after: " now",
      },
      benefits: [
        "High-quality silicone material",
        "Scratch- and fingerprint-resistant coatings",
        "High-quality silicone material",
        "5-year print warranty",
      ],
      createNow: "Create your case now",
    },
    footer: {
      rights: "All rights reserved",
      terms: "Terms",
      privacy: "Privacy Policy",
      cookie: "Cookie Policy",
    },
  },

  fa: {
    nav: {
      theme: "تغییر تم",
      lang: "تغییر زبان",
      login: "ورود",
      signUp: "ثبت‌ نام",
      signOut: "خروج",
      case: "ساخت مدل",
    },
    home: {
      heroBefore: "عکس خودتو بنداز رو یه قاب گوشیِ ",
      heroHighlight: "اختصاصی",
      heroAfter: "",
      introBefore: "خاطره‌های قشنگت رو روی یه قاب گوشیِ ",
      introHighlight: "فقط مال خودت",
      introAfter:
        " ثبت کن. تو SnakeShop فقط از گوشیت محافظت نمی‌کنیم، از خاطره‌هات هم مراقبت می‌کنیم",
      features: [
        "جنس باکیفیت و بادوام",
        "۵ سال گارانتی چاپ",
        "پشتیبانی از آیفون‌های جدید",
      ],
      count: "۱٬۲۵۰",
      customers: "مشتری راضی",
      reviews: {
        titleBefore: "",
        titleHighlight: "مشتری‌هامون",
        titleAfter: " چی می‌گن",
        review1Before:
          "«این نمونه‌کار یه مثال خیلی خوبه از اینکه چطوری باید از محصول استفاده کرد. نشون می‌ده تو دنیای واقعی چطور کار می‌کنه و چطور می‌شه بیشترین بهره رو ازش برد. ",
        review1Highlight: "کیفیت عکس فوق‌العاده شفافه",
        review1After:
          "؛ رو قاب قبلیم عکس بعد از چند هفته به زردی می‌زد. عاشقشم»",
        user1: "جاناتان",
        review2Before:
          "«من معمولاً گوشیم رو با کلیدهام تو یه جیب می‌ذارم و همین باعث شده بود رو همه‌ی قاب‌های قبلیم خط‌وخش‌های بدی بیفته. این یکی، جز یه خش خیلی کم‌پیدا گوشه‌ش،",
        review2Highlight: "بعد از حدود شش ماه هنوز مثل روز اول نو می‌مونه",
        review2After: ".»",
        user2: "سارا",
      },
      upload: {
        before: "عکستو آپلود کن و ",
        highlight: "قاب مخصوص خودتو",
        after: " همین حالا بگیر",
      },
      benefits: [
        "جنس سیلیکونی باکیفیت",
        "پوشش ضدخش و ضدلک انگشت",
        "جنس سیلیکونی باکیفیت",
        "۵ سال گارانتی چاپ",
      ],
      createNow: "همین حالا قابتو بساز",
    },
    footer: {
      rights: "تمامی حقوق محفوظ است",
      terms: "شرایط استفاده",
      privacy: "حریم خصوصی",
      cookie: "سیاست کوکی‌ها",
    },
  },
};

export type Locale = keyof typeof dictionaries;
