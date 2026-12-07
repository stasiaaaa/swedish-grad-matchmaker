import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";

export function PasswordField({
  name,
  label,
  signup,
  required = true,
}: {
  name: string;
  label: string;
  signup?: boolean;
  required?: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div>
      <label htmlFor={name}>{label}</label>
      <div className="relative">
        <Input
          className="pr-10"
          id={name}
          name={name}
          type={shown ? "text" : "password"}
          autoComplete={signup ? "new-password" : "current-password"}
          required={required}
        />
        <button
          className="absolute inset-y-0 right-0 px-3"
          type="button"
          aria-label={(shown ? "Hide " : "Show ") + label.toLowerCase()}
          aria-pressed={shown}
          onClick={() => setShown(!shown)}
        >
          {shown ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}
