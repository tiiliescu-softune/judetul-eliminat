import { contactEmail, operatorName } from "@/lib/legal";

/** Operator + contact line for legal pages; shows a visible placeholder until configured. */
export default function LegalContact() {
  const name = operatorName();
  const email = contactEmail();
  return (
    <p>
      Site-ul este administrat de <b>{name ?? "[OPERATOR_NAME nesetat]"}</b>. Ne poți scrie la{" "}
      {email ? <a href={`mailto:${email}`}>{email}</a> : <b>[CONTACT_EMAIL nesetat]</b>}, în română sau engleză.
    </p>
  );
}
