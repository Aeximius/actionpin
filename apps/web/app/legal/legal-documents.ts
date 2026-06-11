import { FileLock2, Scale, type LucideIcon } from "lucide-react"

export type LegalDocumentKey = "privacy-policy" | "terms-and-conditions"

export type LegalLink = {
  href: `/${LegalDocumentKey}`
  title: string
}

export type LegalSection = {
  id: string
  title: string
  paragraphs: string[]
  items?: string[]
}

export type LegalDocument = {
  description: string
  highlights: string[]
  icon: LucideIcon
  key: LegalDocumentKey
  lastUpdated: string
  metaDescription: string
  metaTitle: string
  path: `/${LegalDocumentKey}`
  sections: LegalSection[]
  title: string
}

const lastUpdated = "May 11, 2026"

const legalDocumentOrder: LegalDocumentKey[] = [
  "privacy-policy",
  "terms-and-conditions",
]

const legalDocuments: Record<LegalDocumentKey, LegalDocument> = {
  "privacy-policy": {
    key: "privacy-policy",
    path: "/privacy-policy",
    title: "Privacy Policy",
    metaTitle: "Privacy Policy",
    metaDescription:
      "Learn how action pin collects, uses, stores, and shares account, repository, billing, and support data.",
    lastUpdated,
    icon: FileLock2,
    description:
      "This Privacy Policy explains how action pin collects, uses, and protects information when you use the website, sign in, connect GitHub, submit contact requests, or use billing and security workflow features.",
    highlights: [
      "We collect account data from GitHub, Google, and one-time email sign-in flows.",
      "We process repository metadata and GitHub Actions workflow data to run scans, findings, and remediation flows.",
      "Stripe handles payment details; action pin stores subscription and billing-status metadata.",
      "AI features for private repositories are optional and only apply if your organization enables them.",
    ],
    sections: [
      {
        id: "scope",
        title: "1. Scope",
        paragraphs: [
          "This Privacy Policy applies to the action pin website at actionpin.dev, the hosted application, related APIs, and customer support interactions.",
          "By using action pin, you acknowledge that we need to process certain information to authenticate users, connect GitHub organizations and repositories, scan GitHub Actions workflows, manage subscriptions, and operate the service securely.",
        ],
      },
      {
        id: "information-we-collect",
        title: "2. Information We Collect",
        paragraphs: [
          "We collect information you provide directly, information we receive from connected services, and information generated while operating the product.",
        ],
        items: [
          "Account and profile data, such as your name, email address, avatar, authentication provider identifiers, and session records.",
          "Contact and support data, such as the full name, work email, team size, and message you submit through contact forms or support emails.",
          "GitHub connection data, such as GitHub account and organization metadata, installation identifiers, repository metadata, workflow file paths, workflow contents required for scanning, pull request and checks context, findings, remediation run records, and related activity logs.",
          "Billing and subscription data, such as customer and subscription identifiers, selected plan, billing status, billing-period information, and related event records from Stripe.",
          "Operational and security data, such as timestamps, authentication events, request context, and similar diagnostic information needed to run, protect, and improve the service.",
        ],
      },
      {
        id: "how-we-use-information",
        title: "3. How We Use Information",
        paragraphs: [
          "We use collected information to operate action pin, deliver requested features, communicate with you, keep the service secure, and meet contractual and legal obligations.",
        ],
        items: [
          "Authenticate users and maintain sign-in sessions.",
          "Install and manage GitHub App connections for the accounts and repositories you choose.",
          "Scan GitHub Actions workflows, generate findings, show repository and policy posture, and create remediation records or reviewable pull requests.",
          "Process subscription checkout, billing portal access, subscription reconciliation, and account status updates.",
          "Send one-time login codes, product or billing notices, and responses to support or sales inquiries.",
          "Monitor service reliability, investigate abuse or security incidents, and improve product quality.",
        ],
      },
      {
        id: "ai-features",
        title: "4. AI Features",
        paragraphs: [
          "action pin may generate policy recommendations or related security guidance using AI-backed workflows.",
          "If AI features are used for private repositories, that processing depends on your organization enabling the relevant option. If you do not enable that option, do not use private-repository AI features.",
        ],
      },
      {
        id: "sharing",
        title: "5. How We Share Information",
        paragraphs: [
          "We do not sell personal information. We share information only as needed to run the service, complete transactions, or comply with legal obligations.",
        ],
        items: [
          "With infrastructure, hosting, database, queueing, and security providers that support the operation of action pin.",
          "With GitHub and other identity providers when you choose to authenticate or connect those services.",
          "With Stripe for payments, billing events, and customer portal functionality.",
          "With email-delivery providers for sign-in codes, billing notices, and support workflows.",
          "With AI or automation providers only to the extent needed for enabled recommendation or remediation features.",
          "If required by law, regulation, legal process, or a valid governmental request, or to protect the rights, safety, and security of action pin, our users, or others.",
        ],
      },
      {
        id: "retention",
        title: "6. Data Retention",
        paragraphs: [
          "We retain information for as long as needed to provide the service, maintain security and business records, enforce agreements, and satisfy legal or operational requirements.",
          "Retention periods may vary by data type. For example, account, subscription, repository, workflow, findings, and activity records may be retained while your workspace remains active and for a reasonable period afterward for security, audit, and support purposes.",
        ],
      },
      {
        id: "security",
        title: "7. Security",
        paragraphs: [
          "We use technical and organizational measures intended to protect information against unauthorized access, loss, misuse, and disclosure. No system is perfectly secure, and we cannot guarantee absolute security.",
          "You are responsible for protecting your own account credentials and for reviewing the scopes and repository selections you approve when installing or configuring the GitHub App.",
        ],
      },
      {
        id: "choices",
        title: "8. Your Choices",
        paragraphs: [
          "You can choose whether to connect GitHub, whether to purchase a paid plan, and whether to enable optional AI features for private repositories.",
          "If you want to access, correct, delete, or export account information, or if you want us to review a privacy request, contact support@actionpin.dev. We will handle requests in line with applicable law and our operational obligations.",
        ],
      },
      {
        id: "children-and-changes",
        title: "9. Children and Policy Changes",
        paragraphs: [
          "action pin is intended for business and professional use and is not directed to children.",
          "We may update this Privacy Policy from time to time. If we make material changes, we will post the updated version here and update the Last Updated date above.",
        ],
      },
      {
        id: "contact",
        title: "10. Contact",
        paragraphs: [
          "For privacy questions or requests, contact support@actionpin.dev.",
        ],
      },
    ],
  },
  "terms-and-conditions": {
    key: "terms-and-conditions",
    path: "/terms-and-conditions",
    title: "Terms and Conditions",
    metaTitle: "Terms and Conditions",
    metaDescription:
      "Review the terms that govern your use of action pin, GitHub connections, subscriptions, and workflow security features.",
    lastUpdated,
    icon: Scale,
    description:
      "These Terms and Conditions govern your use of the action pin website, hosted application, GitHub App workflows, paid plans, and related services.",
    highlights: [
      "Use action pin only for repositories, organizations, and data you are authorized to connect and review.",
      "GitHub App access is limited to the scopes you approve through GitHub and the repositories or accounts you choose.",
      "You keep ownership of your repository content; we receive only the limited rights needed to operate the service.",
      "Paid plans, renewals, and billing changes are managed through Stripe-backed checkout and customer portal flows.",
    ],
    sections: [
      {
        id: "acceptance",
        title: "1. Acceptance of Terms",
        paragraphs: [
          "By accessing or using action pin, you agree to these Terms and Conditions. If you do not agree, do not use the service.",
          "If you use action pin on behalf of a company or organization, you represent that you have authority to bind that entity to these Terms.",
        ],
      },
      {
        id: "service-use",
        title: "2. Use of the Service",
        paragraphs: [
          "action pin is designed to help teams review GitHub Actions workflows, identify security findings, manage policy posture, and coordinate remediation activity.",
          "You may use the service only in compliance with applicable law, your agreements with GitHub and other providers, and these Terms.",
        ],
      },
      {
        id: "accounts",
        title: "3. Accounts and Access",
        paragraphs: [
          "You are responsible for the accuracy of your account information and for maintaining the confidentiality of your login credentials and one-time sign-in codes.",
          "You are also responsible for activity that occurs under your account, including actions taken by team members you authorize to access your workspace.",
        ],
      },
      {
        id: "github-permissions",
        title: "4. GitHub Connections and Permissions",
        paragraphs: [
          "To use connected repository features, you may sign in with GitHub or install the action pin GitHub App. By doing so, you authorize action pin to access the GitHub data and repository scopes you approve through GitHub.",
          "You must only connect organizations, repositories, and workflow data that you are authorized to access and authorize us to process. You remain responsible for reviewing GitHub App permissions, repository selections, and resulting workflow or pull request actions.",
        ],
      },
      {
        id: "acceptable-use",
        title: "5. Acceptable Use",
        paragraphs: [
          "You may not use action pin to abuse, disrupt, or interfere with the service or any third-party system.",
        ],
        items: [
          "Do not use the service to access repositories, organizations, or accounts without authorization.",
          "Do not attempt to reverse engineer, bypass security controls, probe for vulnerabilities, or interfere with other customers' use of the service.",
          "Do not use the service to violate law, infringe intellectual property rights, distribute malware, or facilitate harmful or deceptive conduct.",
        ],
      },
      {
        id: "billing",
        title: "6. Paid Plans and Billing",
        paragraphs: [
          "Some features require a paid plan. Paid subscriptions, billing portal access, and related checkout flows are handled through Stripe.",
          "You are responsible for all applicable taxes, payment obligations, and keeping billing information current. Unless otherwise stated, subscriptions renew according to the billing settings and cancellation choices shown in your Stripe-backed billing flow.",
        ],
      },
      {
        id: "ownership",
        title: "7. Ownership and License",
        paragraphs: [
          "You retain ownership of your repositories, workflows, findings context, and other content you or your connected providers make available through the service.",
          "You grant action pin a limited, non-exclusive right to host, copy, process, analyze, transmit, and display that content only as needed to operate, secure, and improve the service, including generating findings, remediation records, and related user-visible outputs.",
          "We retain all rights in the action pin service, software, documentation, branding, and related intellectual property.",
        ],
      },
      {
        id: "privacy",
        title: "8. Privacy and AI Features",
        paragraphs: [
          "Your use of action pin is also subject to the Privacy Policy.",
          "If you enable AI-backed features, you acknowledge that relevant repository, workflow, finding, or policy content may be processed to generate recommendations or other outputs for the enabled workspace.",
        ],
      },
      {
        id: "availability",
        title: "9. Availability, Changes, and Suspension",
        paragraphs: [
          "We may update, modify, suspend, or discontinue features at any time, including to maintain security, comply with law, prevent abuse, or improve the service.",
          "We may suspend or terminate access if we reasonably believe your use creates security risk, violates these Terms, or exposes us or others to legal or operational harm.",
        ],
      },
      {
        id: "disclaimers",
        title: "10. Disclaimers and Limitation of Liability",
        paragraphs: [
          "action pin is provided on an as available and as is basis. To the maximum extent permitted by law, we disclaim implied warranties, including implied warranties of merchantability, fitness for a particular purpose, and non-infringement.",
          "Security findings, recommendations, and remediation suggestions are operational tools, not legal advice, compliance certifications, or guarantees that a repository or workflow is secure.",
          "To the maximum extent permitted by law, action pin will not be liable for indirect, incidental, special, consequential, exemplary, or punitive damages, or for loss of profits, revenue, goodwill, data, or business opportunities arising from or related to your use of the service.",
        ],
      },
      {
        id: "termination",
        title: "11. Termination",
        paragraphs: [
          "You may stop using the service at any time. We may terminate or suspend access as described in these Terms.",
          "Sections that by their nature should survive termination, including provisions about ownership, payments owed, disclaimers, liability limits, and dispute-related rights or obligations, will survive termination.",
        ],
      },
      {
        id: "updates-and-contact",
        title: "12. Updates and Contact",
        paragraphs: [
          "We may update these Terms from time to time. If you continue using action pin after updated Terms become effective, that continued use constitutes acceptance of the updated Terms.",
          "For questions about these Terms, contact support@actionpin.dev.",
        ],
      },
    ],
  },
}

export function getLegalDocument(key: LegalDocumentKey) {
  return legalDocuments[key]
}

export function getLegalDocuments() {
  return legalDocumentOrder.map((key) => legalDocuments[key])
}

export const legalLinks: LegalLink[] = getLegalDocuments().map((document) => ({
  href: document.path,
  title: document.title,
}))
