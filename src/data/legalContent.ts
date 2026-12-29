export type LegalItem = {
  title?: string;
  body?: string;
  bullets?: string[];
};

export type LegalSection = {
  title: string;
  intro?: string;
  items?: LegalItem[];
  bullets?: string[];
};

const companyContact = [
  "Webxkey (Private) Limited",
  "Company registration number: PV00320807",
  "Trading name: Sportynix",
  "Registered address: 273/1 D Warana Road ,Central Place, Thihariya",
  "Business telephone: 0332292223",
  "General email: info@sportynix.com",
  "Support email: support@sportynix.com",
  "Privacy enquiries: privacy@sportynix.com",
];

export const termsSections: LegalSection[] = [
  {
    title: "1. Eligibility and Acceptance",
    intro:
      "You must be at least 13 years old to create and use a Sportynix account. Users under 18 must use the service with parent or guardian permission where required.",
    bullets: [
      "You have the legal capacity to accept these Terms.",
      "The information you provide is accurate and current.",
      "You will comply with applicable laws and venue rules.",
      "You will not use Sportynix for fraudulent or unlawful purposes.",
      "If you act for a club, company, team, or venue, you confirm that you have authority to do so.",
    ],
  },
  {
    title: "2. Description of Services",
    intro:
      "Sportynix is a digital platform operated by Webxkey (Private) Limited for venue discovery, bookings, payments, teams, challenges, tournaments, leagues, and user communications.",
    bullets: [
      "Discover sports venues and facilities.",
      "View venue information and available booking slots.",
      "Make normal and recurring bookings.",
      "Pay advances and other booking-related amounts.",
      "Receive confirmations and QR codes.",
      "Manage teams, challenges, tournaments, and leagues.",
      "Communicate with users and venue operators.",
      "Earn and use eligible points or promotional benefits.",
      "Submit ratings, reviews, photos, and other content.",
      "Use real-time chat, team coordination, challenge communication, and live-scoring related features where supported.",
    ],
  },
  {
    title: "3. Account Registration and Security",
    items: [
      {
        title: "Account creation",
        bullets: [
          "Accounts may be created with email, telephone number, password, one-time password, Google Sign-In, or other supported methods.",
          "Email registration may require OTP verification.",
          "You must provide accurate, current, and complete information.",
          "You may not impersonate another person, misuse promotions through multiple accounts, or transfer your account without permission.",
        ],
      },
      {
        title: "Account security",
        bullets: [
          "Keep your login credentials confidential.",
          "Protect access to your device.",
          "Notify us immediately of unauthorised access.",
          "You remain responsible for activity on your account unless caused by our fault.",
        ],
      },
      {
        title: "Account termination",
        bullets: [
          "You may stop using Sportynix and request account deletion at any time.",
          "We may restrict, suspend, or terminate an account that violates these Terms, creates payment risk, misuses points, makes fraudulent bookings, abuses users or venues, or creates security concerns.",
        ],
      },
    ],
  },
  {
    title: "4. Venue Information, Availability, and Booking Flow",
    intro:
      "Venue descriptions, prices, operating hours, rules, and availability may be supplied by venue operators and can change.",
    bullets: [
      "Displayed availability is not guaranteed until the booking is successfully created.",
      "Where an advance is required, confirmation depends on successful payment verification.",
      "A temporary slot hold is not a confirmed booking.",
      "Held slots may be released if checkout is not completed within the displayed period.",
      "Booking availability may be shown in real time but remains subject to venue changes, payment verification, and operational limits.",
    ],
  },
  {
    title: "5. Normal Bookings",
    intro:
      "A normal booking covers one specific date and time period. Consecutive slots may be combined into one continuous booking with one reference and one QR code.",
    bullets: [
      "Unless partial cancellation is expressly supported, cancellation of a combined booking applies to the entire booking.",
    ],
  },
  {
    title: "6. Permanent and Recurring Bookings",
    bullets: [
      "A permanent booking reserves recurring time periods based on weekday, time, venue, and recurrence settings.",
      "The full series may not be prepaid.",
      "The initial advance normally applies only to the first generated occurrence unless stated otherwise before payment.",
      "Future occurrences may be generated and charged separately according to venue rules.",
      "Cancelling a permanent series does not automatically refund completed, used, or non-refundable occurrences.",
      "Future unpaid occurrences do not create a refundable amount.",
      "Sportynix or the venue may suspend or end a permanent booking because of non-payment, venue closure, repeated no-shows, scheduling changes, or misuse.",
    ],
  },
  {
    title: "7. Booking Prices and Additional Charges",
    bullets: [
      "The booking summary displays the applicable venue price, duration, advance requirement, taxes, service charges, discounts, points, and other fees.",
      "You are responsible for reviewing the total amount before payment.",
      "Prices may vary by venue, sport, date, time, court, demand, promotion, or booking type.",
      "Additional services purchased directly at a venue may have separate charges.",
    ],
  },
  {
    title: "8. Advance Payments and Balances",
    bullets: [
      "Some bookings require an advance before confirmation.",
      "The required amount will be shown before checkout.",
      "The advance forms part of the total booking price unless stated otherwise.",
      "The remaining balance must be paid under the venue's rules.",
      "A booking requiring an advance is not payment-confirmed until Sportynix receives and verifies successful payment notification.",
      "Failure to pay the balance may result in cancellation, refusal of entry, or other venue action.",
    ],
  },
  {
    title: "9. Online Payments Through PayHere",
    bullets: [
      "Sportynix may use PayHere and other approved providers to process online payments.",
      "You may be redirected to a PayHere-controlled interface.",
      "Your payment is subject to PayHere's terms and your bank or payment provider rules.",
      "Sportynix may receive transaction references, order IDs, payment method details, masked card data, status updates, and similar transaction information.",
      "Sportynix does not require your full card number or security code directly.",
      "Submitting payment or seeing a return screen does not by itself confirm success.",
      "Payment is treated as successful only after processor confirmation is received and verified.",
    ],
  },
  {
    title: "10. Payment Statuses",
    bullets: [
      "Pending means the payment is still being processed or verified.",
      "Successful means the payment has been verified as received.",
      "Failed means the payment did not complete successfully.",
      "Cancelled means the payment flow was cancelled.",
      "Refunded means a successful payment was returned.",
      "Chargeback or reversed means the payment was disputed or reversed through the banking or payment network.",
      "Pending, failed, or cancelled payments are not successful payments.",
    ],
  },
  {
    title: "11. Booking Confirmation and QR Codes",
    bullets: [
      "Where payment is required, booking confirmation depends on successful payment verification and availability.",
      "Where no advance is required, confirmation follows the venue's booking rules.",
      "Confirmed bookings may receive a QR code or digital confirmation.",
      "QR codes are valid only for the associated booking and must not be altered, duplicated, resold, or fraudulently shared.",
    ],
  },
  {
    title: "12. Payments at the Venue",
    bullets: [
      "Outstanding amounts may be paid at the venue by PayHere, cash, or another accepted method where supported.",
      "Venue-side PayHere payments may appear in Sportynix payment history after verification or reconciliation.",
      "Payments made directly to a venue outside Sportynix may require a receipt or venue confirmation before a dispute can be investigated.",
    ],
  },
  {
    title: "13. Saved Payment Methods",
    bullets: [
      "Where supported, Sportynix may let you authorise secure tokenisation of a payment method by PayHere or another provider.",
      "Sportynix may store a provider-issued token, card brand, masked number, payment type, and expiry information.",
      "Sportynix does not store the card security code.",
      "Removing a saved payment method does not delete records that must be retained for legal, accounting, security, or dispute reasons.",
      "Saved methods are not charged unless you authorise the relevant transaction or accept an automated payment arrangement.",
    ],
  },
  {
    title: "14. Cancellations and Refunds",
    bullets: [
      "All cancellations and refunds are governed by the Refund and Cancellation Policy and any venue-specific terms shown before booking.",
      "Eligibility may depend on notice period, whether the booking started, whether the customer attended, the payment type, and whether the venue cancelled.",
      "Late cancellations and no-shows may be non-refundable.",
      "Refunds are not automatic merely because a request was submitted.",
    ],
  },
  {
    title: "15. Modifications and Venue Cancellations",
    bullets: [
      "A booking change is valid only when confirmed through Sportynix or authorised by the venue and reflected in the booking record.",
      "If a venue cannot provide the booked facility, it may offer a replacement time, replacement facility, account credit, points, or a full or applicable refund.",
      "You do not have to accept a materially different replacement service.",
    ],
  },
  {
    title: "16. Payment Disputes and Chargebacks",
    bullets: [
      "Contact Sportynix support before initiating a chargeback so the transaction can be investigated.",
      "Sportynix may provide booking, attendance, communication, payment, QR verification, and refund records to banks, PayHere, card networks, or authorities in response to disputes.",
      "Fraudulent chargebacks or false payment claims may result in account suspension, recovery action, cancellation of bookings, or reporting to authorities.",
    ],
  },
  {
    title: "17. Communication Features",
    items: [
      {
        title: "Chat and messaging",
        bullets: [
          "Real-time messaging may be provided through WebSocket or similar connection technologies.",
          "Direct messages, team chats, challenge chats, voice messages, and media sharing must comply with these Terms.",
        ],
      },
      {
        title: "Push notifications",
        bullets: [
          "Notifications may be sent through OneSignal or another provider for bookings, messages, payment updates, team activity, and security alerts.",
          "You can manage notification preferences through app settings or device settings where supported.",
        ],
      },
    ],
  },
  {
    title: "18. Sportynix Points and Rewards",
    bullets: [
      "Points, rewards, vouchers, and promotional credits have no cash value unless expressly stated.",
      "They cannot be exchanged for cash and may be subject to expiry and programme-specific rules.",
      "They may be reversed if the qualifying booking is cancelled, refunded, charged back, or identified as fraudulent.",
      "They may be restored where an eligible cancellation or refund is approved under the applicable rules.",
    ],
  },
  {
    title: "19. Venue Conduct and Safety",
    bullets: [
      "You must comply with venue rules, staff instructions, safety requirements, dress requirements, age restrictions, equipment rules, and applicable laws.",
      "Venues may refuse entry or remove users for dangerous or abusive behaviour, intoxication, damage to property, failure to pay, fraudulent booking information, or failure to follow rules.",
      "Sporting activities involve inherent risks, and you are responsible for assessing whether you are physically able to participate.",
    ],
  },
  {
    title: "20. Teams, Challenges, Tournaments, and Leagues",
    bullets: [
      "Participation may be subject to additional organiser rules.",
      "Users and organisers must provide accurate results and information.",
      "Sportynix may correct, remove, or investigate manipulated scores, fraudulent applications, misleading records, or abusive conduct.",
      "Competition payments may be subject to additional terms shown before payment.",
    ],
  },
  {
    title: "21. User Content and Communication",
    bullets: [
      "You retain ownership of content you submit, including profile information, reviews, photographs, team content, messages, and recordings.",
      "You grant Sportynix a non-exclusive, worldwide, royalty-free licence to host, process, display, reproduce, and distribute that content as needed to operate and improve the service.",
      "You must not submit unlawful, threatening, discriminatory, obscene, abusive, misleading, or malware-related content.",
      "We may remove or restrict content that violates these Terms.",
    ],
  },
  {
    title: "22. Prohibited Activities",
    bullets: [
      "Creating false or malicious bookings.",
      "Manipulating availability, pricing, QR codes, payment statuses, reviews, scores, or points.",
      "Using stolen, unauthorised, or fraudulent payment methods.",
      "Avoiding legitimate booking charges.",
      "Reverse engineering, scraping, or interfering with the service.",
      "Accessing another user's account or uploading malicious software.",
      "Harassing users, venues, or staff or using Sportynix for illegal activity.",
    ],
  },
  {
    title: "23. Third-Party Services",
    bullets: [
      "Sportynix may integrate with PayHere, Google, Apple, Microsoft Azure, OneSignal, mapping providers, mobile networks, banks, and app stores.",
      "Third-party services are governed by their own terms and privacy practices.",
      "Sportynix is not responsible for interruptions or decisions solely controlled by a third party, but will take reasonable steps to assist where connected to the service.",
    ],
  },
  {
    title: "24. Service Availability",
    bullets: [
      "Sportynix does not guarantee uninterrupted or error-free availability.",
      "The service may be restricted temporarily for maintenance, security, legal compliance, technical issues, or events beyond our control.",
      "Verified payment or booking failures caused by technical issues will be handled under the Refund and Cancellation Policy.",
    ],
  },
  {
    title: "25. Intellectual Property",
    bullets: [
      "The Sportynix brand, software, design, graphics, databases, logos, and platform content are owned by or licensed to Webxkey (Private) Limited.",
      "You may not copy, modify, distribute, sell, reverse engineer, or create derivative works except where permitted by law or expressly authorised.",
      "The app and website are licensed, not sold, for personal and permitted business use under these Terms.",
    ],
  },
  {
    title: "26. Disclaimer and Limitation of Liability",
    bullets: [
      "Sportynix facilitates access to services supplied by venue operators and other third parties.",
      "Venue operators remain responsible for the condition, safety, availability, and delivery of their facilities and services.",
      "To the maximum extent permitted by law, Sportynix is not responsible for indirect, incidental, or consequential losses arising from use of the service.",
      "Nothing in these Terms excludes liability that cannot lawfully be excluded.",
      "The service is provided on an 'as is' and 'as available' basis, and real-time features, venue information, or bookings may still be affected by external factors.",
    ],
  },
  {
    title: "27. Indemnification",
    bullets: [
      "You agree to indemnify and hold harmless Sportynix, Webxkey (Private) Limited, and their officers, employees, and agents from claims, damages, or expenses arising from your misuse of the service, your violation of these Terms, or your infringement of another party's rights.",
    ],
  },
  {
    title: "28. Suspension and Termination",
    bullets: [
      "You may stop using Sportynix and request account deletion at any time.",
      "We may suspend or terminate access because of serious or repeated violations, fraud, payment abuse, security risk, harm to others, legal requirements, unpaid amounts, or fraudulent chargebacks.",
      "Termination does not remove payment, refund, dispute, or record-retention obligations relating to completed transactions.",
    ],
  },
  {
    title: "29. Changes to These Terms",
    bullets: [
      "We may update these Terms to reflect changes in the service, payment processes, laws, security practices, or business operations.",
      "Material changes will be communicated through the service, website, app, email, push notification, or another appropriate method.",
    ],
  },
  {
    title: "30. Governing Law",
    bullets: [
      "These Terms are governed by the laws of Sri Lanka.",
      "Disputes should first be submitted to Sportynix support.",
      "Unresolved disputes may be referred to the courts or other legally authorised dispute-resolution bodies in Sri Lanka.",
    ],
  },
  {
    title: "31. Severability",
    bullets: [
      "If any provision of these Terms is found to be unenforceable, the remaining provisions continue in full force and effect.",
    ],
  },
  {
    title: "32. Entire Agreement",
    bullets: [
      "These Terms, together with the Privacy Policy and Refund and Cancellation Policy, constitute the entire agreement regarding your use of Sportynix and supersede prior related agreements.",
    ],
  },
];

export const privacySections: LegalSection[] = [
  {
    title: "1. Information We Collect",
    items: [
      {
        title: "Information you provide",
        bullets: [
          "Name, email address, telephone number, and profile details.",
          "Authentication credentials when you sign up or sign in.",
          "Booking details, preferences, and customer-support records.",
          "Reviews, ratings, photos, messages, team content, and other content you submit.",
          "Team information when you create or join teams.",
        ],
      },
      {
        title: "Information from third-party services",
        bullets: [
          "When you use Google Sign-In, Sportynix may receive profile information such as your name, email address, and profile picture from Google.",
        ],
      },
      {
        title: "Information from devices and use of the service",
        bullets: [
          "Device type, operating system, app version, log data, and service interactions.",
          "Unique device identifiers, usage data, screens visited, interactions, and time spent in the app or website.",
          "Location information when permission is granted.",
          "Push notification tokens and similar technical identifiers.",
        ],
      },
      {
        title: "Payment-related information",
        bullets: [
          "Payment references, order IDs, amount, currency, status, masked card details, and similar transaction data.",
          "Sportynix does not store your full card number or card security code.",
        ],
      },
      {
        title: "Media and files",
        bullets: [
          "Photos and images uploaded for profile pictures, team logos, venue reviews, or chat.",
          "Voice messages and other media shared in chat or related features.",
          "Camera and gallery access are used only when you explicitly choose to capture or select media.",
        ],
      },
    ],
  },
  {
    title: "2. How We Use Information",
    bullets: [
      "Provide accounts, bookings, payments, confirmations, and customer support.",
      "Manage teams, leagues, chats, reviews, and other product features.",
      "Send transactional notices, booking updates, security alerts, and optional promotions.",
      "Improve the service, monitor performance, and prevent fraud or abuse.",
      "Handle refunds, chargebacks, disputes, reconciliation, and legal compliance.",
      "Authenticate users using JWT or similar technologies and support login methods such as email sign-in and Google Sign-In.",
      "Deliver instant chat messages, team communication, and live updates through real-time communication technologies where supported.",
      "Personalise the experience based on preferences, booking history, favourite venues, and supported engagement features.",
      "Manage points, rewards, referrals, and other gamification or loyalty features.",
    ],
  },
  {
    title: "3. Sharing of Information and Disclosure",
    intro:
      "Sportynix does not sell your personal information. Information may be shared only as reasonably required to operate the service, complete transactions, or meet legal and safety obligations.",
    items: [
      {
        title: "With your consent or because of a feature you use",
        bullets: [
          "Information may be shared with team members, challenge participants, or public competition viewers where a feature requires it.",
          "Reviews, ratings, league information, and messages may be visible to other users depending on the feature you use.",
        ],
      },
      {
        title: "Venue operators",
        bullets: [
          "Relevant booking details, attendee information, and payment status may be shared to deliver the booking.",
        ],
      },
      {
        title: "Payment and financial partners",
        bullets: [
          "Information may be shared with PayHere, banks, card networks, and wallet providers to process payments, refunds, disputes, and fraud checks.",
        ],
      },
      {
        title: "Technology providers",
        bullets: [
          "Cloud hosting, authentication, communications, notifications, maps, monitoring, and app distribution providers may receive information needed to perform their services.",
          "Current providers may include Microsoft Azure, Google, Apple, OneSignal, PayHere, mapping providers, and mobile app stores.",
        ],
      },
      {
        title: "Legal and safety reasons",
        bullets: [
          "Information may be disclosed to comply with law, respond to lawful requests, protect users or Sportynix, investigate fraud, or defend legal claims.",
        ],
      },
      {
        title: "Business transfers",
        bullets: [
          "Information may be transferred in connection with a merger, acquisition, restructuring, financing, or sale of business assets, subject to appropriate protections.",
        ],
      },
    ],
  },
  {
    title: "4. Data Security",
    bullets: [
      "Reasonable safeguards may include TLS or HTTPS encryption, JWT or similar authentication controls, restricted administrative permissions, secure storage, payment-notification verification, logging, monitoring, backups, and access restrictions.",
      "No transmission or storage system can be guaranteed completely secure.",
      "Users should use strong passwords and never share passwords, PINs, one-time passwords, or card security codes.",
    ],
  },
  {
    title: "5. Payment and Booking Records",
    bullets: [
      "Sportynix retains transaction records for payment history, venue reconciliation, refund processing, accounting, tax requirements, fraud prevention, dispute handling, support, and legal compliance.",
      "Deleting an account does not necessarily require immediate deletion of transaction records that must be retained.",
    ],
  },
  {
    title: "6. Data Retention",
    bullets: [
      "Information is retained only as long as reasonably necessary for the purposes described in this Policy.",
      "Retention may be required for active accounts, booking and payment records, tax and legal obligations, dispute resolution, fraud prevention, and agreement enforcement.",
      "Different categories of information may have different retention periods.",
    ],
  },
  {
    title: "7. Account Deletion",
    bullets: [
      "You may request account deletion through an available in-app feature or by contacting support.",
      "After a valid request, the account may be disabled, removed, deleted, de-identified, or disassociated where reasonably possible.",
      "Messages delivered to other users may remain available to those recipients.",
      "Booking, payment, refund, fraud-prevention, and compliance records may still be retained where necessary or legally required.",
      "Profile information may be deleted or de-identified, while aggregated non-identifiable analytics data may be retained.",
    ],
  },
  {
    title: "8. Your Choices and Rights",
    bullets: [
      "Request access to personal information held about you.",
      "Correct inaccurate information and update profile or contact details.",
      "Delete your account.",
      "Remove an available saved payment method.",
      "Withdraw optional permissions such as location, camera, microphone, photo access, or notifications.",
      "Opt out of promotional communications.",
      "Raise a privacy-related question or complaint.",
    ],
  },
  {
    title: "9. App Permissions",
    bullets: [
      "Internet access is required for core account, booking, payment, messaging, and application functions.",
      "Location is optional and used for nearby venues and distance calculations.",
      "Camera and photo access are optional and used for profile media, reviews, chat media, and QR-related features.",
      "Microphone is optional and used for voice messages or supported media.",
      "Notifications are optional and used for booking, payment, team, message, and security alerts.",
    ],
  },
  {
    title: "10. Cookies and Website Technologies",
    bullets: [
      "The website may use cookies and similar technologies for essential functionality, authentication, security, preference storage, performance understanding, and fraud prevention.",
      "Disabling essential cookies may affect website functionality.",
    ],
  },
  {
    title: "11. Children's Privacy",
    bullets: [
      "Sportynix is not intended for children under 13.",
      "If Sportynix learns that personal information from a child under 13 has been collected, reasonable steps will be taken to delete it.",
      "Parents or guardians who believe a child has provided information should contact Sportynix.",
    ],
  },
  {
    title: "12. International Processing",
    bullets: [
      "Some service providers may process or store information outside Sri Lanka.",
      "Where international transfers occur, Sportynix takes reasonable steps to use appropriate contractual, organisational, and technical protections.",
    ],
  },
  {
    title: "13. Third-Party Services and Links",
    bullets: [
      "The service may contain links to or integrations with third-party platforms.",
      "Their collection and use of information are governed by their own privacy policies.",
    ],
  },
  {
    title: "14. Changes to This Privacy Policy",
    bullets: [
      "This Policy may be updated because of changes in technology, payment services, legal requirements, or Sportynix features.",
      "Material changes will be communicated through the website, application, email, push notification, or another appropriate method.",
    ],
  },
  {
    title: "15. Consent",
    bullets: [
      "By using Sportynix, you consent to the collection, use, and sharing of your information as described in this Privacy Policy.",
    ],
  },
];

export const refundSections: LegalSection[] = [
  {
    title: "1. Venue-Specific Cancellation Conditions",
    bullets: [
      "Different venues may apply different cancellation deadlines and refund conditions.",
      "The applicable conditions will be displayed during booking, in the booking summary, in venue information, or through another clear notice before confirmation.",
      "Where there is a conflict between this general policy and a venue-specific condition, the venue-specific condition applies unless it conflicts with applicable law or a specific protection in this policy.",
    ],
  },
  {
    title: "2. Cancellation by the Customer",
    bullets: [
      "Customers may request cancellation through the Sportynix app or by contacting support.",
      "Refund eligibility depends on the venue deadline, time remaining before the booking, whether the booking has started or been completed, the payment type, and whether the booking is normal or permanent.",
      "A cancellation request is not completed until confirmed in Sportynix or by authorised support staff.",
    ],
  },
  {
    title: "3. Eligible Customer Cancellations",
    bullets: [
      "Where the customer cancels within the permitted period, the outcome may be a full refund, partial refund, rescheduling, Sportynix credit or points accepted by the customer, or another disclosed remedy.",
      "Any retained amount is based on the conditions shown before confirmation.",
    ],
  },
  {
    title: "4. Late Cancellations and No-Shows",
    bullets: [
      "A cancellation after the permitted deadline may be non-refundable.",
      "A customer who does not attend without cancelling is treated as a no-show.",
      "No-shows are generally non-refundable because the reserved facility could not reasonably be offered to another customer.",
      "Late cancellations and no-shows may also affect points, rewards, account standing, and future permanent-booking eligibility.",
    ],
  },
  {
    title: "5. Cancellation by a Venue or Sportynix",
    bullets: [
      "A full refund is normally available where the venue cancels, the venue is closed, the reserved facility is unavailable and no acceptable replacement is provided, a system error caused successful payment without a valid booking, or the same transaction was charged more than once.",
      "An alternative date, facility, account credit, or Sportynix points may be offered instead, but you do not have to accept a materially different replacement.",
    ],
  },
  {
    title: "6. Normal Bookings and Consecutive Slots",
    bullets: [
      "Consecutive time slots may be combined into one booking with one reference and QR code.",
      "Unless partial cancellation is specifically supported and approved, cancellation and refund treatment applies to the entire combined booking.",
    ],
  },
  {
    title: "7. Permanent Bookings",
    bullets: [
      "The initial advance ordinarily applies only to the first generated occurrence unless another arrangement was shown before payment.",
      "Future unpaid occurrences do not create a refundable payment.",
      "Cancelling a permanent series stops eligible future occurrences but does not refund completed or already-used bookings.",
      "Each paid occurrence is assessed separately under the applicable venue cancellation conditions.",
    ],
  },
  {
    title: "8. Advance Payments",
    bullets: [
      "Where only an advance has been paid, the maximum refundable amount is normally limited to the amount actually paid.",
      "An unpaid balance does not form part of the refund.",
      "Eligible refundable advances will normally be returned through the original payment method or another approved method.",
    ],
  },
  {
    title: "9. Payments Made at the Venue",
    bullets: [
      "Booking payments made through PayHere may be refunded under this policy after payment and booking records are verified.",
      "For cash, bank transfer, or other direct booking payments, the venue may be responsible for issuing the refund.",
      "Sportynix may assist with investigation but may require a receipt, payment reference, booking reference, venue confirmation, or proof of amount paid.",
    ],
  },
  {
    title: "10. Failed, Pending, or Cancelled Payment Attempts",
    bullets: [
      "A failed or cancelled payment attempt is not a successful payment and therefore normally does not require a refund.",
      "A pending payment should be investigated before attempting another payment.",
      "If a bank or wallet shows a deduction while Sportynix shows failed or pending, contact support and provide the booking reference, approximate payment time, amount, and available transaction reference.",
    ],
  },
  {
    title: "11. Duplicate or Incorrect Charges",
    bullets: [
      "Where Sportynix verifies that you were charged more than once for the same booking, the duplicate successful charge will be refunded.",
      "Where an incorrect amount was charged because of a confirmed Sportynix system error, Sportynix will investigate and provide the appropriate refund or correction.",
      "Separate booking attempts, separate booking references, or user-confirmed purchases are not automatically treated as duplicates.",
    ],
  },
  {
    title: "12. Refund Methods",
    bullets: [
      "Approved refunds will normally be returned to the original payment method where technically supported.",
      "Card payments may be refunded through PayHere.",
      "If automated refunds are not supported, an approved refund may be completed manually through a verified bank account or another agreed method.",
      "Before a manual refund, Sportynix may request information needed to verify the recipient and bank account.",
    ],
  },
  {
    title: "13. Refund Processing Times",
    bullets: [
      "Sportynix aims to review a complete refund request within five business days.",
      "Additional information or venue confirmation may be required before a decision is made.",
      "After approval, card refunds may appear immediately as a void or may take about 5 to 10 business days or longer depending on PayHere, the bank, card network, wallet provider, and refund method.",
    ],
  },
  {
    title: "14. Points, Discounts, and Promotional Credits",
    bullets: [
      "Sportynix points and promotional credits have no cash value and are not refunded as cash.",
      "Where points were used for an eligible cancelled booking, they may be restored according to the applicable promotion rules.",
      "Points earned from a booking may be reversed if that booking is cancelled, refunded, charged back, fraudulent, or treated as a no-show where the programme rules allow it.",
      "Discounts and promotional benefits are not separately refundable beyond the amount actually paid.",
    ],
  },
  {
    title: "15. Non-Refundable Circumstances",
    bullets: [
      "A refund may be refused where the customer completed or used the booking, did not attend, cancelled after the deadline, violated venue rules, engaged in fraud, provided incorrect booking information, or requested refund of an unpaid amount.",
      "Nothing in this section removes rights that cannot legally be excluded.",
    ],
  },
  {
    title: "16. Chargebacks and Payment Disputes",
    bullets: [
      "Customers should contact Sportynix before filing a chargeback so the issue can be investigated.",
      "When responding to disputes, Sportynix may provide booking confirmations, payment verification, QR verification, attendance records, venue communications, cancellation history, refund history, and customer-support correspondence to the relevant financial or legal parties.",
      "Fraudulent disputes or knowingly false claims may result in account restriction or other appropriate action.",
    ],
  },
  {
    title: "17. How to Request a Refund",
    bullets: [
      "Submit the request through the Sportynix application, the public refund request page at https://sportynix.com/refund-request, or contact support@sportynix.com.",
      "Include your full name, email address or telephone number linked to the account, booking reference, payment or transaction reference where available, payment amount, reason for the request, and any relevant evidence or venue communication.",
      "Do not send your PIN, password, one-time password, full card number, or card security code.",
    ],
  },
];

export const legalContact = companyContact;
