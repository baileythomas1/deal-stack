import type { Dispatch, SetStateAction } from "react";
import { CheckboxField, FieldGrid, FormSection, NumberField, PercentField, SelectField, TextField } from "./form-fields";
import { PROPERTY_TYPE_OPTIONS, makeUnit, type AnalyzerFormState, type UnitInput } from "./types";

type Setter = Dispatch<SetStateAction<AnalyzerFormState>>;

function sectionUpdater<K extends keyof AnalyzerFormState>(setForm: Setter, key: K) {
  return (patch: Partial<AnalyzerFormState[K]>) => setForm((f) => ({ ...f, [key]: { ...f[key], ...patch } }));
}

const AMORTIZATION_OPTIONS = [
  { value: "180", label: "15 years" },
  { value: "240", label: "20 years" },
  { value: "300", label: "25 years" },
  { value: "360", label: "30 years" },
];

const TERM_OPTIONS = [
  { value: "12", label: "1 year" },
  { value: "24", label: "2 years" },
  { value: "36", label: "3 years" },
  { value: "60", label: "5 years" },
];

const APPRECIATION_OPTIONS = [
  { value: "0", label: "0%" },
  { value: "0.02", label: "2%" },
  { value: "0.04", label: "4%" },
];

export function DealAnalyzerForm({ form, setForm }: { form: AnalyzerFormState; setForm: Setter }) {
  const updateProperty = sectionUpdater(setForm, "property");
  const updatePurchase = sectionUpdater(setForm, "purchase");
  const updateFinancing = sectionUpdater(setForm, "financing");
  const updateIncome = sectionUpdater(setForm, "income");
  const updateExpenses = sectionUpdater(setForm, "expenses");
  const updateStrategy = sectionUpdater(setForm, "strategy");
  const updateAssumptions = sectionUpdater(setForm, "assumptions");

  function updateUnit(id: string, patch: Partial<UnitInput>) {
    updateIncome({ units: form.income.units.map((u) => (u.id === id ? { ...u, ...patch } : u)) });
  }
  function addUnit() {
    updateIncome({ units: [...form.income.units, makeUnit({ label: `Unit ${form.income.units.length + 1}` })] });
  }
  function removeUnit(id: string) {
    updateIncome({ units: form.income.units.filter((u) => u.id !== id) });
  }

  return (
    <div className="flex flex-col gap-6">
      <FormSection title="Property">
        <FieldGrid>
          <TextField label="Address" value={form.property.address} onChange={(address) => updateProperty({ address })} placeholder="123 Main St, Toronto, ON" />
          <SelectField
            label="Property type"
            value={form.property.propertyType}
            onChange={(propertyType) => updateProperty({ propertyType })}
            options={PROPERTY_TYPE_OPTIONS}
          />
          <NumberField label="Beds per unit" value={form.property.bedsPerUnit} onChange={(bedsPerUnit) => updateProperty({ bedsPerUnit })} min={0} />
          <NumberField label="Baths per unit" value={form.property.bathsPerUnit} onChange={(bathsPerUnit) => updateProperty({ bathsPerUnit })} min={0} step={0.5} />
          <NumberField label="Square footage" value={form.property.sqft} onChange={(sqft) => updateProperty({ sqft })} min={0} suffix="sqft" />
          <NumberField label="Year built" value={form.property.yearBuilt} onChange={(yearBuilt) => updateProperty({ yearBuilt })} min={1800} />
        </FieldGrid>
      </FormSection>

      <FormSection title="Purchase">
        <FieldGrid>
          <NumberField label="Purchase price" value={form.purchase.purchasePrice} onChange={(purchasePrice) => updatePurchase({ purchasePrice })} min={0} suffix="CAD" />
          <SelectField
            label="Province"
            value={form.purchase.province}
            onChange={(province) => updatePurchase({ province })}
            options={[{ value: "ON", label: "Ontario" }]}
          />
          <SelectField
            label="Municipality"
            value={form.purchase.municipality}
            onChange={(municipality) => updatePurchase({ municipality })}
            options={[
              { value: "", label: "Other (provincial LTT only)" },
              { value: "Toronto", label: "Toronto (+ municipal LTT)" },
            ]}
          />
          <NumberField label="Legal fees" value={form.purchase.closingCostsLegal} onChange={(closingCostsLegal) => updatePurchase({ closingCostsLegal })} min={0} />
          <NumberField label="Inspection" value={form.purchase.closingCostsInspection} onChange={(closingCostsInspection) => updatePurchase({ closingCostsInspection })} min={0} />
          <NumberField label="Appraisal" value={form.purchase.closingCostsAppraisal} onChange={(closingCostsAppraisal) => updatePurchase({ closingCostsAppraisal })} min={0} />
        </FieldGrid>
        <div className="mt-3">
          <CheckboxField
            label="First-time home buyer (eligible for LTT rebate)"
            checked={form.purchase.isFirstTimeBuyer}
            onChange={(isFirstTimeBuyer) => updatePurchase({ isFirstTimeBuyer })}
          />
        </div>
        <p className="mt-2 text-xs text-navy-500">
          Ontario only in this build — land transfer tax for other provinces isn&apos;t populated yet.
        </p>
      </FormSection>

      <FormSection title="Financing">
        <FieldGrid>
          <TextField label="Lender" value={form.financing.lender} onChange={(lender) => updateFinancing({ lender })} placeholder="e.g. TD, Scotiabank, MCAP" />
          <PercentField label="Down payment" valueFraction={form.financing.downPaymentRate} onChangeFraction={(downPaymentRate) => updateFinancing({ downPaymentRate })} max={100} />
          <PercentField label="Interest rate" valueFraction={form.financing.interestRate} onChangeFraction={(interestRate) => updateFinancing({ interestRate })} max={25} />
          <SelectField
            label="Amortization"
            value={String(form.financing.amortizationMonths)}
            onChange={(v) => updateFinancing({ amortizationMonths: Number(v) })}
            options={AMORTIZATION_OPTIONS}
          />
          <SelectField
            label="Term"
            value={String(form.financing.termMonths)}
            onChange={(v) => updateFinancing({ termMonths: Number(v) })}
            options={TERM_OPTIONS}
          />
          <SelectField
            label="Rate type"
            value={form.financing.rateType}
            onChange={(rateType) => updateFinancing({ rateType })}
            options={[
              { value: "FIXED", label: "Fixed" },
              { value: "VARIABLE", label: "Variable" },
            ]}
          />
        </FieldGrid>
        <div className="mt-3 flex flex-col gap-2">
          <CheckboxField
            label="CMHC-insured mortgage"
            checked={form.financing.isCmhcInsured}
            onChange={(isCmhcInsured) => updateFinancing({ isCmhcInsured })}
          />
          {form.financing.isCmhcInsured && (
            <CheckboxField
              label="Finance the CMHC premium into the mortgage (vs. pay up front)"
              checked={form.financing.cmhcPremiumFinanced}
              onChange={(cmhcPremiumFinanced) => updateFinancing({ cmhcPremiumFinanced })}
            />
          )}
        </div>
      </FormSection>

      <FormSection title="Income">
        <div className="flex flex-col gap-3">
          {form.income.units.map((unit, i) => (
            <div key={unit.id} className="flex flex-wrap items-end gap-3 rounded-md border border-navy-200 p-3">
              <TextField label={`Unit ${i + 1} label`} value={unit.label} onChange={(label) => updateUnit(unit.id, { label })} />
              <NumberField label="Monthly rent" value={unit.monthlyRent} onChange={(monthlyRent) => updateUnit(unit.id, { monthlyRent })} min={0} suffix="/mo" />
              <CheckboxField label="Owner-occupied" checked={unit.isOwnerOccupied} onChange={(isOwnerOccupied) => updateUnit(unit.id, { isOwnerOccupied })} />
              {form.income.units.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeUnit(unit.id)}
                  className="ml-auto text-xs font-medium text-warning-600 hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={addUnit}
            className="self-start rounded-md border border-navy-200 px-3 py-1.5 text-xs font-medium text-navy-700 hover:border-gold-500 hover:text-gold-600"
          >
            + Add unit
          </button>
        </div>
        <FieldGrid>
          <NumberField
            label="Other monthly income"
            value={form.income.otherMonthlyIncome}
            onChange={(otherMonthlyIncome) => updateIncome({ otherMonthlyIncome })}
            min={0}
            suffix="parking, laundry, storage"
          />
          <PercentField label="Vacancy rate assumption" valueFraction={form.income.vacancyRate} onChangeFraction={(vacancyRate) => updateIncome({ vacancyRate })} max={100} />
        </FieldGrid>
      </FormSection>

      <FormSection title="Operating Expenses">
        <FieldGrid>
          <NumberField label="Property tax" value={form.expenses.propertyTax} onChange={(propertyTax) => updateExpenses({ propertyTax })} min={0} suffix="/yr" />
          <NumberField label="Insurance" value={form.expenses.insurance} onChange={(insurance) => updateExpenses({ insurance })} min={0} suffix="/yr" />
          <NumberField label="Utilities (owner-paid)" value={form.expenses.utilities} onChange={(utilities) => updateExpenses({ utilities })} min={0} suffix="/yr" />
          <NumberField
            label="Property management"
            value={form.expenses.propertyManagementFee}
            onChange={(propertyManagementFee) => updateExpenses({ propertyManagementFee })}
            min={0}
            suffix="/yr"
          />
          <NumberField
            label="Maintenance reserve"
            value={form.expenses.maintenanceReserve}
            onChange={(maintenanceReserve) => updateExpenses({ maintenanceReserve })}
            min={0}
            suffix="/yr"
          />
          <NumberField label="HOA / condo fees" value={form.expenses.hoaCondoFees} onChange={(hoaCondoFees) => updateExpenses({ hoaCondoFees })} min={0} suffix="/yr" />
          <NumberField
            label="Landscaping / snow removal"
            value={form.expenses.landscapingSnow}
            onChange={(landscapingSnow) => updateExpenses({ landscapingSnow })}
            min={0}
            suffix="/yr"
          />
        </FieldGrid>
      </FormSection>

      <FormSection title="BRRRR (optional)">
        <CheckboxField label="This is a BRRRR deal" checked={form.strategy.isBrrrr} onChange={(isBrrrr) => updateStrategy({ isBrrrr })} />
        {form.strategy.isBrrrr && (
          <FieldGrid>
            <NumberField label="Rehab budget" value={form.strategy.rehabBudget} onChange={(rehabBudget) => updateStrategy({ rehabBudget })} min={0} />
            <NumberField label="After-repair value (ARV)" value={form.strategy.arv} onChange={(arv) => updateStrategy({ arv })} min={0} />
            <PercentField label="Refinance LTV" valueFraction={form.strategy.refinanceLtv} onChangeFraction={(refinanceLtv) => updateStrategy({ refinanceLtv })} max={100} />
          </FieldGrid>
        )}
      </FormSection>

      <FormSection title="Analysis Assumptions">
        <p className="mb-3 text-xs text-navy-500">
          Not property data — these drive the projection metrics (equity growth, IRR, Investment Score) and aren&apos;t part of §7.1&apos;s
          property fields.
        </p>
        <FieldGrid>
          <SelectField
            label="Appreciation rate"
            value={String(form.assumptions.appreciationRate)}
            onChange={(v) => updateAssumptions({ appreciationRate: Number(v) })}
            options={APPRECIATION_OPTIONS}
          />
          <NumberField
            label="Holding period"
            value={form.assumptions.holdingPeriodYears}
            onChange={(holdingPeriodYears) => updateAssumptions({ holdingPeriodYears })}
            min={1}
            suffix="years"
          />
          <PercentField label="Selling costs at exit" valueFraction={form.assumptions.sellingCostRate} onChangeFraction={(sellingCostRate) => updateAssumptions({ sellingCostRate })} max={100} />
          <PercentField label="Comparable market cap rate" valueFraction={form.assumptions.marketCapRate} onChangeFraction={(marketCapRate) => updateAssumptions({ marketCapRate })} max={100} />
          <PercentField
            label="Condition severity (deferred maintenance)"
            valueFraction={form.assumptions.conditionSeverity}
            onChangeFraction={(conditionSeverity) => updateAssumptions({ conditionSeverity })}
            max={100}
          />
        </FieldGrid>
      </FormSection>
    </div>
  );
}
