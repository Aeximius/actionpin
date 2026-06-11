import { LegalDocumentPage } from "@/components/shadcn-space/blocks/dialog-block-06/dialog"

import { getLegalDocument, legalLinks } from "../legal/legal-documents"
import { buildPageMetadata } from "../site-metadata"

const document = getLegalDocument("terms-and-conditions")

export const metadata = buildPageMetadata({
  title: document.metaTitle,
  description: document.metaDescription,
  path: document.path,
})

export default function TermsAndConditionsPage() {
  return <LegalDocumentPage document={document} links={legalLinks} />
}
