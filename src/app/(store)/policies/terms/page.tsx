import { PolicyPage } from "@/components/store/policy-page";
import { termsPolicy } from "@/lib/policy-content";

export default function TermsPolicyPage() {
  return <PolicyPage content={termsPolicy} />;
}
