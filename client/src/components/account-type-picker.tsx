import { ACCOUNT_TYPES, type AccountType } from "@/lib/catalog"

/** "I am a…" radios, submitted as `accountType`. No preselection at signup, so nobody is mislabelled by default. */
export function AccountTypePicker({ value, onChange }: { value?: AccountType; onChange?: (v: AccountType) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">I am a property</legend>
      <div className="grid grid-cols-2 gap-2">
        {ACCOUNT_TYPES.map((t) => (
          <label
            key={t.value}
            className="flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm transition hover:bg-muted has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name="accountType"
              value={t.value}
              required
              defaultChecked={value === t.value}
              onChange={() => onChange?.(t.value)}
              className="mt-0.5 accent-primary"
            />
            <span>
              <span className="block font-medium">{t.label}</span>
              <span className="block text-xs text-muted-foreground">{t.hint}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
