"use client";

import { type ReactNode, useId } from "react";

import { MAX_YEARS, type NdaFormData, type PartyInfo } from "@/lib/nda";

interface NdaFormProps {
  data: NdaFormData;
  onChange: (data: NdaFormData) => void;
}

const fieldClass =
  "rounded-md border border-rule bg-paper text-[15px] text-ink placeholder:text-ink-muted/70 focus:border-pen focus:outline-2 focus:outline-offset-1 focus:outline-pen/30 disabled:opacity-50";
const inputClass = `${fieldClass} mt-1.5 block w-full px-3 py-2`;
const yearsInputClass = `${fieldClass} w-16 px-2 py-1`;

export function NdaForm({ data, onChange }: NdaFormProps) {
  const set = <K extends keyof NdaFormData>(key: K, value: NdaFormData[K]) =>
    onChange({ ...data, [key]: value });

  const setParty = (party: "party1" | "party2", key: keyof PartyInfo, value: string) =>
    onChange({ ...data, [party]: { ...data[party], [key]: value } });

  return (
    <form className="mt-8 space-y-10" onSubmit={(event) => event.preventDefault()}>
      <Fieldset legend="Agreement terms">
        <TextField
          label="Purpose"
          hint="How Confidential Information may be used"
          multiline
          value={data.purpose}
          onChange={(value) => set("purpose", value)}
        />
        <TextField
          label="Effective date"
          type="date"
          value={data.effectiveDate}
          onChange={(value) => set("effectiveDate", value)}
        />
        <TermChoice
          legend="MNDA term"
          hint="How long this agreement lasts"
          name="mndaTermType"
          selected={data.mndaTermType}
          onSelect={(value) => set("mndaTermType", value)}
          options={[
            {
              value: "expires",
              label: "Expires after",
              years: {
                value: data.mndaTermYears,
                onChange: (value) => set("mndaTermYears", value),
              },
            },
            { value: "untilTerminated", label: "Continues until terminated" },
          ]}
        />
        <TermChoice
          legend="Term of confidentiality"
          hint="How long Confidential Information is protected"
          name="confidentialityTermType"
          selected={data.confidentialityTermType}
          onSelect={(value) => set("confidentialityTermType", value)}
          options={[
            {
              value: "years",
              label: "Protected for",
              years: {
                value: data.confidentialityYears,
                onChange: (value) => set("confidentialityYears", value),
              },
            },
            { value: "perpetual", label: "In perpetuity" },
          ]}
        />
        <TextField
          label="Governing law"
          hint="The state whose laws govern the agreement"
          placeholder="Delaware"
          value={data.governingLaw}
          onChange={(value) => set("governingLaw", value)}
        />
        <TextField
          label="Jurisdiction"
          hint="City or county and state where disputes are heard"
          placeholder="New Castle, DE"
          value={data.jurisdiction}
          onChange={(value) => set("jurisdiction", value)}
        />
        <TextField
          label="Modifications"
          hint="Optional changes to the Standard Terms"
          multiline
          value={data.modifications}
          onChange={(value) => set("modifications", value)}
        />
      </Fieldset>

      {(["party1", "party2"] as const).map((party, index) => (
        <Fieldset key={party} legend={`Party ${index + 1}`}>
          <TextField
            label="Company"
            value={data[party].company}
            onChange={(value) => setParty(party, "company", value)}
          />
          <TextField
            label="Signer’s name"
            value={data[party].name}
            onChange={(value) => setParty(party, "name", value)}
          />
          <TextField
            label="Signer’s title"
            value={data[party].title}
            onChange={(value) => setParty(party, "title", value)}
          />
          <TextField
            label="Notice address"
            hint="Email or postal address for legal notices"
            value={data[party].noticeAddress}
            onChange={(value) => setParty(party, "noticeAddress", value)}
          />
        </Fieldset>
      ))}
    </form>
  );
}

function Fieldset({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-5">
      <legend className="mb-4 w-full border-b border-rule pb-2 text-lg font-semibold">
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}

interface TextFieldProps {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "date";
  placeholder?: string;
  multiline?: boolean;
}

function TextField({
  label,
  hint,
  value,
  onChange,
  type = "text",
  placeholder,
  multiline = false,
}: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const shared = {
    id,
    value,
    placeholder,
    "aria-describedby": hint ? hintId : undefined,
    className: inputClass,
  };

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-[13px] text-ink-muted">
          {hint}
        </p>
      )}
      {multiline ? (
        <textarea
          {...shared}
          rows={3}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input {...shared} type={type} onChange={(event) => onChange(event.target.value)} />
      )}
    </div>
  );
}

interface TermOption<T extends string> {
  value: T;
  label: string;
  /** When set, the option has a "number of years" input. */
  years?: { value: string; onChange: (value: string) => void };
}

interface TermChoiceProps<T extends string> {
  legend: string;
  hint: string;
  name: string;
  selected: T;
  onSelect: (value: T) => void;
  options: TermOption<T>[];
}

function TermChoice<T extends string>({
  legend,
  hint,
  name,
  selected,
  onSelect,
  options,
}: TermChoiceProps<T>) {
  const id = useId();

  return (
    <fieldset aria-describedby={`${id}-hint`}>
      <legend className="text-sm font-medium">{legend}</legend>
      <p id={`${id}-hint`} className="text-[13px] text-ink-muted">
        {hint}
      </p>
      <div className="mt-2 space-y-2">
        {options.map((option) => {
          const optionId = `${id}-${option.value}`;
          const isSelected = selected === option.value;
          return (
            <div key={option.value} className="flex min-h-9 items-center gap-2.5">
              <input
                id={optionId}
                type="radio"
                name={name}
                value={option.value}
                checked={isSelected}
                onChange={() => onSelect(option.value)}
                className="size-4 accent-pen"
              />
              <label htmlFor={optionId} className="text-[15px]">
                {option.label}
              </label>
              {option.years && (
                <YearsInput
                  label={`${legend}: number of years`}
                  disabled={!isSelected}
                  {...option.years}
                />
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

interface YearsInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}

function YearsInput({ label, value, onChange, disabled }: YearsInputProps) {
  return (
    <>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_YEARS}
        step={1}
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={yearsInputClass}
      />
      <span className="text-[15px]">{value.trim() === "1" ? "year" : "years"}</span>
    </>
  );
}
