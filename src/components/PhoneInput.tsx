import { COUNTRIES } from "../data/countries";

type Props = {
  code: string;
  number: string;
  onCode: (v: string) => void;
  onNumber: (v: string) => void;
};

export default function PhoneInput({ code, number, onCode, onNumber }: Props) {
  return (
    <div className="flex gap-2">
      <select
        aria-label="Kode negara"
        className="field !w-auto max-w-[9.5rem] shrink-0"
        value={code}
        onChange={(e) => onCode(e.target.value)}
      >
        {COUNTRIES.map((c) => (
          <option key={c.code} value={c.dial}>
            {c.flag} +{c.dial}
          </option>
        ))}
      </select>
      <input
        aria-label="Nomor WhatsApp"
        className="field"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="81234567890"
        value={number}
        // hanya angka
        onChange={(e) => onNumber(e.target.value.replace(/\D/g, ""))}
        maxLength={14}
      />
    </div>
  );
}
