import { PolicyPage } from "@/components/store/policy-page";
import { returnsPolicy } from "@/lib/policy-content";

export default function ReturnsPolicyPage() {
  return <PolicyPage content={returnsPolicy} />;
}
