import { LegalDocumentPage } from "@/components/shadcn-space/blocks/dialog-block-06/dialog"

import { getLegalDocument, legalLinks } from "../legal/legal-documents"
import { buildPageMetadata } from "../site-metadata"

const document = getLegalDocument("privacy-policy")

export const metadata = buildPageMetadata({
  title: document.metaTitle,
  description: document.metaDescription,
  path: document.path,
})

export default function PrivacyPolicyPage() {
  return <LegalDocumentPage document={document} links={legalLinks} />
}
