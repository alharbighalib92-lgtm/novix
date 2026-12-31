import type { Locale } from "./types";

export type LegalSlug = "terms" | "refund" | "privacy";

export interface LegalDoc {
  title: string;
  lead: string;
  sections: { h: string; p: string[] }[];
}

/** Date the policies were last changed (ISO). Update it with every edit. */
export const LEGAL_UPDATED = "2027-01-01";

export const LEGAL_ORDER: LegalSlug[] = ["terms", "refund", "privacy"];

export const legal: Record<LegalSlug, Record<Locale, LegalDoc>> = {
  terms: {
    ar: {
      title: "الشروط والأحكام",
      lead: "تنظّم هذه الشروط استخدامك لموقع NOVIX وطلبك لخدماتنا. بإنشاء حساب أو تأكيد طلب، فأنت توافق عليها.",
      sections: [
        {
          h: "من نحن",
          p: [
            "NOVIX للحلول الرقمية استوديو يعمل من المملكة العربية السعودية. نصمم ونطور المواقع والمتاجر الإلكترونية وتطبيقات الجوال، ونقدّم تصميم الواجهات وتجربة المستخدم والهوية البصرية والموشن جرافيكس وحلول الذكاء الاصطناعي وصيانة المواقع.",
            "يمكنك التواصل معنا في أي وقت عبر صفحة «تواصل معنا» أو من رسائل الطلب في حسابك.",
          ],
        },
        {
          h: "الحساب",
          p: [
            "تحتاج إلى حساب لتأكيد الطلب ومتابعته. أنت مسؤول عن صحة بياناتك وعن سرية كلمة المرور، وعن أي نشاط يتم من حسابك.",
            "يحق لنا إيقاف أي حساب يُستخدم في احتيال أو إساءة أو مخالفة لهذه الشروط.",
          ],
        },
        {
          h: "الخدمات والباقات",
          p: [
            "تُوضّح صفحة كل خدمة ما تشمله الباقة، ومدة التنفيذ، وعدد جولات التعديل. ما لم يُذكر في الباقة أو الإضافات المختارة لا يدخل في نطاق العمل.",
            "أي عمل خارج النطاق يُتفق عليه كتابياً كطلب مستقل أو إضافة بسعر واضح قبل البدء.",
          ],
        },
        {
          h: "الأسعار والدفع",
          p: [
            "الأسعار بالريال السعودي، والمبلغ الظاهر في صفحة الدفع هو المبلغ النهائي المستحق للطلب.",
            "الدفع الإلكتروني (مدى، البطاقات الائتمانية، Apple Pay) تتم معالجته عبر بوابة طويق باي، ولا نطّلع على بيانات بطاقتك ولا نخزّنها.",
            "في حال التحويل البنكي، يبدأ العمل بعد تأكيد وصول المبلغ إلى حسابنا.",
            "يُطبّق كوبون الخصم مرة واحدة على الطلب ولا يُستبدل نقداً.",
          ],
        },
        {
          h: "محفظة نوفكس",
          p: [
            "رصيد المحفظة بالريال السعودي، وتستخدمه لدفع طلباتك في موقعنا. المحفظة ليست حساباً بنكياً، ولا يُنقل رصيدها لشخص آخر ولا يُستخدم خارج نوفكس.",
            "رصيد المحفظة لا تنتهي صلاحيته.",
            "يمكنك طلب استرجاع المبلغ الذي شحنته ولم تستخدمه، ونعيده بنفس طريقة الدفع.",
            "الهدايا والكاش باك والتعويضات تُستخدم لدفع الطلبات فقط، ولا تُستبدل نقداً.",
          ],
        },
        {
          h: "التنفيذ والتسليم",
          p: [
            "تبدأ مدة التنفيذ من تاريخ تأكيد الدفع واستلامنا للمحتوى والصلاحيات اللازمة (مثل الشعار والنصوص وبيانات الدخول للمنصة).",
            "يمكنك متابعة كل مرحلة من لوحة حسابك: الاستلام، الاكتشاف، التصميم، التطوير، المراجعة، ثم التسليم.",
            "إذا تأخرت ملاحظاتك أو المحتوى المطلوب، تتمدد مدة التنفيذ بقدر التأخير. وإذا توقف التواصل من جهتك لمدة 30 يوماً متصلة، يحق لنا إغلاق المشروع وتسليم ما أُنجز حتى تاريخه.",
          ],
        },
        {
          h: "التعديلات",
          p: [
            "عدد جولات التعديل محدد في كل باقة. الجولة الواحدة قائمة ملاحظات مجمّعة تُرسل مرة واحدة. أما باقات الصيانة الشهرية فلها تعديلات محتوى كل شهر بدل جولات التعديل، كما هو موضح في الباقة.",
            "التعديلات التي تغيّر فكرة العمل أو نطاقه بعد اعتماد التصميم تُعامل كعمل إضافي.",
          ],
        },
        {
          h: "التزاماتك",
          p: [
            "تقديم محتوى تملك حق استخدامه، ولا يخالف الأنظمة المعمول بها في المملكة العربية السعودية أو حقوق الآخرين.",
            "الرد على الأسئلة والملاحظات في وقت معقول، ومنحنا الصلاحيات اللازمة للعمل.",
          ],
        },
        {
          h: "المنصات والخدمات الخارجية",
          p: [
            "عند العمل على منصات مثل سلة وزد وShopify، أو استخدام نطاقات وقوالب وتطبيقات مدفوعة، تخضع تلك الخدمات لشروط مزوديها ورسومهم، وتكون اشتراكاتها على حسابك ما لم يُذكر غير ذلك.",
            "لا نتحمل مسؤولية تغييرات أو أعطال أو رسوم تفرضها تلك المنصات.",
          ],
        },
        {
          h: "الملكية الفكرية",
          p: [
            "تنتقل إليك ملكية التصاميم والملفات النهائية الخاصة بمشروعك بعد سداد كامل المبلغ.",
            "تبقى الأدوات والمكونات البرمجية العامة التي نستخدمها في أكثر من مشروع ملكاً لنا، ونمنحك حق استخدامها ضمن مشروعك دون قيد زمني.",
            "يحق لنا عرض العمل في معرض أعمالنا، إلا إذا طلبت منا عدم ذلك كتابياً.",
          ],
        },
        {
          h: "الضمان والدعم",
          p: [
            "نصلح مجاناً أي خلل برمجي في العمل المسلّم تبلغنا به خلال 30 يوماً من التسليم، ما لم يكن ناتجاً عن تعديل من طرف آخر أو تغيير في منصة خارجية.",
          ],
        },
        {
          h: "حدود المسؤولية",
          p: [
            "لا تتجاوز مسؤوليتنا في أي حال المبلغ الذي دفعته عن الطلب المعني، ولا نتحمل الخسائر غير المباشرة مثل فوات الأرباح.",
          ],
        },
        {
          h: "النظام المطبّق وتعديل الشروط",
          p: [
            "تخضع هذه الشروط لأنظمة المملكة العربية السعودية، ونسعى لحل أي خلاف ودياً قبل اللجوء إلى الجهات المختصة.",
            "قد نحدّث هذه الشروط، ونوضّح تاريخ آخر تحديث أعلى الصفحة. الطلبات المؤكدة قبل التحديث تبقى على الشروط التي أُكّدت عليها.",
          ],
        },
      ],
    },
    en: {
      title: "Terms of service",
      lead: "These terms govern your use of the NOVIX website and your orders for our services. By creating an account or confirming an order, you agree to them.",
      sections: [
        {
          h: "Who we are",
          p: [
            "NOVIX Digital Solutions is a studio based in Saudi Arabia. We design and develop websites, online stores and mobile apps, and provide UI/UX design, brand identity, motion graphics, AI solutions and website maintenance.",
            "You can reach us at any time through the Contact page or from the order messages in your account.",
          ],
        },
        {
          h: "Your account",
          p: [
            "You need an account to confirm and follow an order. You are responsible for the accuracy of your details, for keeping your password private, and for activity on your account.",
            "We may suspend any account used for fraud, abuse or in breach of these terms.",
          ],
        },
        {
          h: "Services and packages",
          p: [
            "Each service page lists what the package includes, the delivery time and the number of revision rounds. Anything not listed in the package or in the add-ons you choose is outside the scope.",
            "Work outside the scope is agreed in writing as a separate order or add-on with a clear price before it starts.",
          ],
        },
        {
          h: "Prices and payment",
          p: [
            "Prices are in Saudi riyals, and the amount shown at checkout is the final amount due for the order.",
            "Online payments (mada, credit cards, Apple Pay) are processed by Tuwaiq Pay. We never see or store your card details.",
            "For bank transfers, work starts once the amount has reached our account.",
            "A discount coupon applies once per order and cannot be exchanged for cash.",
          ],
        },
        {
          h: "NOVIX wallet",
          p: [
            "The wallet holds credit in Saudi riyals that you use to pay for orders on our site. It isn't a bank account, and it can't be transferred to another person or used outside NOVIX.",
            "Wallet credit doesn't expire.",
            "You can ask us to return any top-up money you haven't used. We return it to the way you paid.",
            "Gifts, cashback and compensation can be spent on orders only. They can't be turned into cash.",
          ],
        },
        {
          h: "Delivery",
          p: [
            "The delivery time starts once payment is confirmed and we have received the content and access we need (such as the logo, copy and platform logins).",
            "You can follow every stage from your dashboard: received, discovery, design, development, review and delivered.",
            "If feedback or content is late, the delivery time extends by the same amount. If we hear nothing from you for 30 consecutive days, we may close the project and hand over the work completed to date.",
          ],
        },
        {
          h: "Revisions",
          p: [
            "Each package includes a set number of revision rounds. One round is a single, consolidated list of feedback. Monthly maintenance packages have content edits each month instead of revision rounds, as shown in the package.",
            "Changes that alter the concept or scope after the design is approved are treated as additional work.",
          ],
        },
        {
          h: "Your responsibilities",
          p: [
            "Provide content you have the right to use and that does not breach Saudi law or the rights of others.",
            "Answer questions and feedback in reasonable time and give us the access the work requires.",
          ],
        },
        {
          h: "Third-party platforms",
          p: [
            "When we work on platforms such as Salla, Zid and Shopify, or use paid domains, themes and apps, those services are subject to their providers' terms and fees, and their subscriptions are in your name unless stated otherwise.",
            "We are not responsible for changes, outages or fees imposed by those platforms.",
          ],
        },
        {
          h: "Intellectual property",
          p: [
            "Ownership of the final designs and files made for your project passes to you once the order is paid in full.",
            "General tools and code components we reuse across projects remain ours; you receive a perpetual licence to use them within your project.",
            "We may show the work in our portfolio unless you ask us in writing not to.",
          ],
        },
        {
          h: "Warranty and support",
          p: [
            "We fix, free of charge, any bug in the delivered work that you report within 30 days of delivery, unless it was caused by changes made by someone else or by a third-party platform.",
          ],
        },
        {
          h: "Limitation of liability",
          p: [
            "Our liability is limited to the amount you paid for the order concerned, and we are not liable for indirect losses such as lost profits.",
          ],
        },
        {
          h: "Governing law and changes",
          p: [
            "These terms are governed by the laws of the Kingdom of Saudi Arabia. We aim to settle any dispute amicably before going to the competent authorities.",
            "We may update these terms and show the date of the latest update at the top of this page. Orders confirmed before an update stay under the terms they were confirmed under.",
          ],
        },
      ],
    },
  },

  refund: {
    ar: {
      title: "سياسة الاسترجاع والإلغاء",
      lead: "خدماتنا عمل رقمي يُنفّذ خصيصاً لك، لذلك يعتمد الاسترداد على المرحلة التي وصل إليها مشروعك.",
      sections: [
        {
          h: "قبل بدء العمل",
          p: [
            "يمكنك إلغاء الطلب واسترداد المبلغ كاملاً ما دام في مرحلة «تم الاستلام» ولم يُعقد اجتماع الانطلاق بعد.",
          ],
        },
        {
          h: "أثناء الاكتشاف والتصميم",
          p: [
            "إذا ألغيت الطلب في مرحلة «الاكتشاف» أو «التصميم»، نسترد لك 75% من قيمة الطلب، ونسلّمك ما أُنجز حتى تاريخ الإلغاء.",
          ],
        },
        {
          h: "بعد بدء التطوير",
          p: [
            "بعد انتقال المشروع إلى مرحلة «التطوير» أو ما بعدها لا يُسترد المبلغ، لأن معظم العمل يكون قد نُفّذ. نكمل المشروع أو نسلّمك ما أُنجز حتى تاريخه، حسب رغبتك.",
          ],
        },
        {
          h: "إذا تأخرنا نحن",
          p: [
            "إذا تجاوزنا مدة التنفيذ المعلنة بأكثر من 14 يوماً لسبب يعود إلينا، وليس بسبب تأخر محتوى أو ملاحظات، يحق لك إلغاء الطلب واسترداد المبلغ كاملاً.",
          ],
        },
        {
          h: "الباقات الشهرية",
          p: [
            "كل دفعة تغطي شهراً واحداً. لا نجدّد الاشتراك ولا نخصم منك تلقائياً، وإذا رغبت في الاستمرار تطلب الشهر التالي.",
            "يمكنك الإلغاء واسترداد المبلغ كاملاً قبل أن يبدأ عمل الشهر.",
            "بعد بدء عمل الشهر لا يُسترد مبلغه، وتستمر الخدمة حتى نهايته.",
          ],
        },
        {
          h: "الهدايا المجانية",
          p: [
            "الهدية المرفقة مع الباقة، مثل مقطع الموشن جرافيك، تابعة للطلب نفسه وليس لها قيمة نقدية. وإذا أُلغي الطلب قبل تسليم الهدية، تُلغى معه.",
            "اشتراك سلة برو المجاني لمدة شهر واحد فقط، وبعد تفعيله تُعامل تكلفته كرسوم مدفوعة لطرف ثالث.",
          ],
        },
        {
          h: "ما لا يُسترد",
          p: [
            "رسوم الخدمات الخارجية التي دُفعت لطرف ثالث نيابة عنك، مثل النطاقات والقوالب والتطبيقات واشتراكات المنصات.",
            "قيمة الخصم الممنوح عبر الكوبونات.",
            "الطلبات المسلّمة التي اعتمدتها أو مضى على تسليمها 3 أيام دون ملاحظات.",
          ],
        },
        {
          h: "كيف تطلب الاسترداد",
          p: [
            "أرسل طلب الإلغاء من رسائل الطلب في حسابك، أو عبر صفحة «تواصل معنا» مع رقم الطلب (مثل NVX-260145). نرد عليك خلال يومي عمل.",
          ],
        },
        {
          h: "طريقة ومدة الاسترداد",
          p: [
            "يُعاد المبلغ بنفس طريقة الدفع: إلى البطاقة أو Apple Pay عبر طويق باي، أو بتحويل بنكي إلى الحساب الذي حوّلت منه. وإذا دفعت من محفظة نوفكس، يعود المبلغ إلى المحفظة.",
            "نُصدر الاسترداد خلال 5 أيام عمل من الموافقة، وقد يستغرق ظهوره في حسابك من 5 إلى 14 يوم عمل حسب البنك.",
          ],
        },
      ],
    },
    en: {
      title: "Refund and cancellation policy",
      lead: "Our services are digital work made specifically for you, so refunds depend on the stage your project has reached.",
      sections: [
        {
          h: "Before work starts",
          p: [
            "You can cancel and receive a full refund while the order is still at “Received” and the kick-off call has not taken place.",
          ],
        },
        {
          h: "During discovery and design",
          p: [
            "If you cancel during “Discovery” or “Design”, we refund 75% of the order value and hand over the work completed up to the cancellation date.",
          ],
        },
        {
          h: "After development starts",
          p: [
            "Once the project has reached “Development” or a later stage, the order is non-refundable because most of the work has been done. We will either complete the project or hand over the work completed to date, as you prefer.",
          ],
        },
        {
          h: "If we are late",
          p: [
            "If we exceed the stated delivery time by more than 14 days for reasons on our side, and not because of late content or feedback, you may cancel and receive a full refund.",
          ],
        },
        {
          h: "Monthly packages",
          p: [
            "Each payment covers one month. We don't renew it or charge you automatically. To continue, you order the next month.",
            "You can cancel and receive a full refund before the month's work starts.",
            "Once the month's work has started, that month isn't refunded, and we keep serving you until it ends.",
          ],
        },
        {
          h: "Free gifts",
          p: [
            "A gift that comes with a package, such as the motion graphics clip, belongs to that order. It has no cash value, and if the order is cancelled before we deliver the gift, the gift is cancelled too.",
            "The free month of Salla Pro is one month only. Once it is activated, its cost is treated as a fee paid to a third party.",
          ],
        },
        {
          h: "What is non-refundable",
          p: [
            "Fees paid to third parties on your behalf, such as domains, themes, apps and platform subscriptions.",
            "Discounts given through coupons.",
            "Delivered orders that you approved, or that passed 3 days after delivery without feedback.",
          ],
        },
        {
          h: "How to request a refund",
          p: [
            "Send your cancellation request from the order messages in your account, or through the Contact page with your order number (for example NVX-260145). We reply within two business days.",
          ],
        },
        {
          h: "How and when you are refunded",
          p: [
            "Refunds go back to the original payment method: to your card or Apple Pay through Tuwaiq Pay, or by bank transfer to the account you paid from. If you paid from your NOVIX wallet, the amount goes back to the wallet.",
            "We issue the refund within 5 business days of approval; it can take 5 to 14 business days to appear, depending on your bank.",
          ],
        },
      ],
    },
  },

  privacy: {
    ar: {
      title: "سياسة الخصوصية",
      lead: "نجمع أقل قدر من البيانات نحتاجه لتنفيذ طلبك، ولا نبيعها ولا نستخدمها للإعلانات. نلتزم بنظام حماية البيانات الشخصية في المملكة العربية السعودية.",
      sections: [
        {
          h: "البيانات التي نجمعها",
          p: [
            "بيانات الحساب: الاسم، البريد الإلكتروني، رقم الجوال، واسم الشركة إن وُجد.",
            "بيانات الطلب: وصف المشروع، الرسائل المتبادلة، والملفات والروابط التي ترسلها لنا.",
            "بيانات الدفع: حالة الدفع ورقم العملية وطريقة الدفع. أما رقم البطاقة كاملاً فيُدخل في صفحة طويق باي مباشرة ولا يصل إلينا.",
            "رسائل نموذج التواصل ومحادثة الموقع، وما ترسله فيها من صور وملفات وتقييم، والاسم ورقم الجوال إن تركتهما فيها. الردود الأولى في المحادثة آلية.",
          ],
        },
        {
          h: "كيف نستخدمها",
          p: [
            "لتنفيذ طلبك ومتابعته، والتواصل معك بخصوصه، وإصدار الإيصالات، وحماية الموقع من الاحتيال، والوفاء بالتزاماتنا النظامية.",
          ],
        },
        {
          h: "مع من نشاركها",
          p: [
            "بوابة الدفع طويق باي (Tuwaiq Pay) لمعالجة المدفوعات، ونرسل لها اسمك ورقم جوالك ورقم الطلب ومبلغه.",
            "مزودو الاستضافة وقواعد البيانات الذين يشغّلون الموقع، ويعالجون البيانات نيابة عنا فقط.",
            "Google ‏(Gmail)، لإرسال رسائلنا الإلكترونية. تحتوي هذه الرسائل على اسمك وبريدك وتفاصيل طلبك.",
            "الجهات الرسمية عندما يُطلب ذلك نظاماً.",
            "لا نبيع بياناتك ولا نشاركها مع أي جهة لأغراض تسويقية.",
          ],
        },
        {
          h: "ملفات تعريف الارتباط",
          p: [
            "نستخدم ملفات تعريف ارتباط ضرورية فقط: واحد لإبقائك مسجّلاً، وواحد لحفظ محادثتك إذا بدأتها. يُحفظ في متصفحك اختيارك للغة وسلتك والمقاطع التي أعجبتك. وما تكتبه في صفحة الطلب يبقى في الصفحة المفتوحة فقط حتى لا يضيع عند تحديثها، ويُحذف عند إتمام الطلب أو تسجيل الخروج أو إغلاق الصفحة. لا نستخدم أدوات تتبّع إعلانية.",
            "نعدّ زوار الموقع بأنفسنا لمعرفة عددهم فقط، برمز مجهول يتغيّر كل يوم ونحذفه بعده. لا نحفظ عنوان جهازك ولا نربط الزيارة باسمك.",
          ],
        },
        {
          h: "حماية البيانات",
          p: [
            "تُرسل البيانات عبر اتصال مشفّر، وتُخزّن كلمات المرور مشفّرة بطريقة لا تسمح لأحد، ولا لنا، بمعرفتها. ويقتصر الوصول إلى بيانات الطلبات على فريق العمل المعني.",
          ],
        },
        {
          h: "مدة الاحتفاظ",
          p: [
            "نحتفظ ببيانات حسابك ما دام الحساب قائماً، وبسجلات الطلبات والمدفوعات المدة التي تتطلبها الأنظمة المحاسبية والضريبية، ثم نحذفها أو نجعلها مجهولة الهوية.",
          ],
        },
        {
          h: "حقوقك",
          p: [
            "يحق لك الاطلاع على بياناتك، وتصحيحها من صفحة الملف الشخصي، وطلب نسخة منها أو حذفها، وسحب موافقتك متى شئت، ما لم يلزمنا نظام بالاحتفاظ بها.",
            "لممارسة أي من هذه الحقوق، راسلنا عبر صفحة «تواصل معنا»، وسنرد خلال 30 يوماً.",
          ],
        },
        {
          h: "الأطفال",
          p: [
            "خدماتنا موجهة للشركات والأفراد البالغين، ولا نجمع عن قصد بيانات من هم دون 18 عاماً.",
          ],
        },
        {
          h: "تحديث السياسة",
          p: [
            "قد نحدّث هذه السياسة ونوضّح تاريخ آخر تحديث أعلى الصفحة، وسنبلغك داخل حسابك بأي تغيير جوهري.",
          ],
        },
      ],
    },
    en: {
      title: "Privacy policy",
      lead: "We collect the least data we need to deliver your order, and we never sell it or use it for advertising. We comply with Saudi Arabia's Personal Data Protection Law.",
      sections: [
        {
          h: "What we collect",
          p: [
            "Account details: name, email address, mobile number and company name if given.",
            "Order details: your project brief, the messages we exchange, and files and links you send us.",
            "Payment details: payment status, transaction number and payment method. Your full card number is entered on Tuwaiq Pay's page and never reaches us.",
            "Messages you send through the contact form and the site chat, the images, files and rating you send there, and your name and mobile number if you leave them. The first replies in the chat are automated.",
          ],
        },
        {
          h: "How we use it",
          p: [
            "To deliver and track your order, contact you about it, issue receipts, protect the site against fraud and meet our legal obligations.",
          ],
        },
        {
          h: "Who we share it with",
          p: [
            "Tuwaiq Pay, to process payments. We send it your name, mobile number, order number and amount.",
            "The hosting and database providers that run the site, who process data only on our behalf.",
            "Google (Gmail), which sends our emails. These emails contain your name, email address and order details.",
            "Public authorities, when the law requires it.",
            "We never sell your data or share it with anyone for marketing.",
          ],
        },
        {
          h: "Cookies",
          p: [
            "We use only essential cookies: one to keep you signed in, and one to keep your chat if you start one. Your language preference, your cart and the Shorts you like are stored in your browser. What you write at checkout stays in the open tab only, so a reload doesn't lose it. It is removed when you order, sign out or close the tab. We use no advertising trackers.",
            "We count visitors ourselves, only to know how many there are, with an anonymous code that changes every day and is deleted afterwards. We don't store your address or link a visit to your name.",
          ],
        },
        {
          h: "Security",
          p: [
            "Data travels over an encrypted connection, and passwords are stored hashed so that no one, including us, can read them. Access to order data is limited to the team working on it.",
          ],
        },
        {
          h: "Retention",
          p: [
            "We keep your account details while your account exists, and order and payment records for as long as accounting and tax rules require. After that we delete or anonymise them.",
          ],
        },
        {
          h: "Your rights",
          p: [
            "You may access your data, correct it from your profile page, request a copy or its deletion, and withdraw your consent at any time, unless the law requires us to keep it.",
            "To use any of these rights, write to us through the Contact page. We reply within 30 days.",
          ],
        },
        {
          h: "Children",
          p: [
            "Our services are for businesses and adults, and we do not knowingly collect data from anyone under 18.",
          ],
        },
        {
          h: "Changes to this policy",
          p: [
            "We may update this policy and show the date of the latest update at the top of this page. We will tell you in your account about any significant change.",
          ],
        },
      ],
    },
  },
};
