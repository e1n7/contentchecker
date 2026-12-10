import React from "react";
import { ChevronDown, Globe2 } from "lucide-react";
import { COUNTRIES } from "@/lib/countries";

export default function CountrySelector({ selectedCountry, onCountryChange }) {
  return (
    <label className="market-select-wrap">
      <Globe2 aria-hidden="true" />
      <select
        aria-label="Select market reference list"
        value={selectedCountry}
        onChange={(event) => onCountryChange(event.target.value)}
      >
        {COUNTRIES.map((country) => (
          <option key={country.code} value={country.code}>
            {country.label.replace(" list", "")}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" />
    </label>
  );
}
