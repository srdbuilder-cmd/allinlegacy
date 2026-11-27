import NumberInput from '../NumberInput.jsx';
import { Card, CardHeader, CardBody, Button } from '../ui/index.jsx';
import { yearsSkilledNursing } from '../../lib/care.js';
import { PLANNING_HORIZON_MIN, PLANNING_HORIZON_MAX } from '../../state/defaults.js';

export default function DefaultsTab({ plan, setters, onReset }) {
  const {
    setCareCosts,
    setCasita,
    setRental,
    setEconomics,
    setSellingCostPct,
    setHomeCareHours,
    setAgeInPlace,
    setCareFinancing,
  } = setters;
  const age = plan.ageInPlace;
  const manualRamp = age.rampMode === 'manual';

  const updateHours = (year, hours) => {
    setHomeCareHours(
      plan.homeCareHours.map((row) => (row.year === year ? { ...row, hours } : row))
    );
  };

  const updateAnchor = (index, field, value) => {
    const next = age.skilledSavingsAnchors.map((row, i) => (i === index ? { ...row, [field]: value } : row));
    setAgeInPlace({ skilledSavingsAnchors: next });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardBody className="bg-beigeLight">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-brandBlack">
              These are the market and planning constants. Change them when you update local care prices or your economic
              view — not for every family.
            </p>
            <Button variant="danger" onClick={onReset} className="whitespace-nowrap">
              Reset to defaults
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-display uppercase tracking-wide text-lg font-normal">Planning horizon</h2>
        </CardHeader>
        <CardBody>
          <NumberInput
            label="Total planning horizon (years)"
            value={plan.careCosts.totalYears}
            onChange={(v) => setCareCosts({ totalYears: v })}
            helpText={`Default ${PLANNING_HORIZON_MIN}–${PLANNING_HORIZON_MAX} years. Extends the Decision chart and Projection tables for a longer life span.`}
          />
          <p className="text-sm text-secondary mt-3">
            Skilled nursing after independent and assisted: {yearsSkilledNursing(plan.careCosts)} years at this horizon.
            Care-phase years are on the Scenarios tab.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-display uppercase tracking-wide text-lg font-normal">Facility care costs</h2>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <NumberInput
              label="Independent living (annual)"
              value={plan.careCosts.independent}
              onChange={(v) => setCareCosts({ independent: v })}
            />
            <NumberInput
              label="Assisted living (annual)"
              value={plan.careCosts.assisted}
              onChange={(v) => setCareCosts({ assisted: v })}
            />
            <NumberInput
              label="Skilled nursing (annual)"
              value={plan.careCosts.skilled}
              onChange={(v) => setCareCosts({ skilled: v })}
            />
          </div>
          <p className="text-sm text-secondary mt-3">Used only for the care-facility path.</p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-display uppercase tracking-wide text-lg font-normal">Age in place (casita and new home)</h2>
        </CardHeader>
        <CardBody>
          <p className="text-sm text-secondary mb-4">
            Paid in-home hours and skilled-at-home intensity are spread evenly across each phase to stay conservative.
            Facility-tier dollars above do not drive casita or new-home care costs.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
            <NumberInput
              label="Hourly care rate"
              value={age.hourlyCareRate}
              onChange={(v) => setAgeInPlace({ hourlyCareRate: v })}
              helpText="Default $35 per hour"
            />
            <NumberInput
              label="Paid care starts (year)"
              value={age.paidCareStartYear}
              onChange={(v) => setAgeInPlace({ paidCareStartYear: v })}
              helpText="Within the pre-skilled block (independent + assisted years)"
            />
            <NumberInput
              label="Hours/week at start of ramp"
              value={age.hoursPerWeekAtCareStart}
              allowDecimal
              onChange={(v) => setAgeInPlace({ hoursPerWeekAtCareStart: v })}
            />
            <NumberInput
              label="Hours/week before skilled"
              value={age.hoursPerWeekPreSkilledMax}
              allowDecimal
              onChange={(v) => setAgeInPlace({ hoursPerWeekPreSkilledMax: v })}
            />
            <NumberInput
              label="Hours/week at full skilled parity"
              value={age.hoursPerWeekSkilledMax}
              allowDecimal
              onChange={(v) => setAgeInPlace({ hoursPerWeekSkilledMax: v })}
            />
          </div>
          <div className="flex flex-wrap gap-3 mb-6">
            <Button
              variant={manualRamp ? 'outline' : 'default'}
              onClick={() => setAgeInPlace({ rampMode: 'even' })}
            >
              Even ramp (default)
            </Button>
            <Button
              variant={manualRamp ? 'default' : 'outline'}
              onClick={() => setAgeInPlace({ rampMode: 'manual' })}
            >
              Manual weekly hours
            </Button>
          </div>
          <h3 className="font-semibold text-brandBlack mb-2">Skilled-at-home savings vs facility (annual)</h3>
          <p className="text-sm text-secondary mb-3">
            At-home skilled cost = facility skilled annual minus interpolated savings at that week’s hours.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            {age.skilledSavingsAnchors.map((row, index) => (
              <div key={index} className="grid grid-cols-2 gap-3 border border-[#C8BCA6] rounded-md p-3">
                <NumberInput
                  label="Hours / week"
                  value={row.hoursPerWeek}
                  allowDecimal
                  onChange={(v) => updateAnchor(index, 'hoursPerWeek', v)}
                />
                <NumberInput
                  label="Savings vs facility"
                  value={row.savings}
                  onChange={(v) => updateAnchor(index, 'savings', v)}
                />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
            <NumberInput
              label="Food (annual)"
              value={plan.casita.foodAnnual}
              onChange={(v) => setCasita({ foodAnnual: v })}
              helpText="Counted in living expenses, not care"
            />
            <NumberInput
              label="Utilities (annual)"
              value={plan.casita.utilitiesAnnual}
              onChange={(v) => setCasita({ utilitiesAnnual: v })}
              helpText="Counted in living expenses, not care"
            />
            {manualRamp && (
              <NumberInput
                label="Year 1 home care (annual)"
                value={plan.casita.homeCareYear1}
                onChange={(v) => setCasita({ homeCareYear1: v })}
                helpText="Manual mode: sets hourly rate from year-1 hours grid"
              />
            )}
          </div>
          {manualRamp && (
            <>
              <h3 className="font-semibold text-brandBlack mb-2">Weekly hours by year (manual)</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {plan.homeCareHours.map((row) => (
                  <NumberInput
                    key={row.year}
                    label={
                      row.year === plan.homeCareHours[plan.homeCareHours.length - 1].year
                        ? `Year ${row.year}+`
                        : `Year ${row.year}`
                    }
                    value={row.hours}
                    onChange={(v) => updateHours(row.year, v)}
                  />
                ))}
              </div>
            </>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-display uppercase tracking-wide text-lg font-normal">Care financing</h2>
        </CardHeader>
        <CardBody>
          <p className="text-sm text-secondary mb-4">
            Default assumption: once income and liquid assets cannot cover care and living, the full shortfall becomes
            care debt at the rate below (100% financed). Lower the percent if you want part of the gap to count as
            unfinanced instead of borrowed.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberInput
              label="Care debt interest rate"
              value={plan.careFinancing.annualRate}
              allowDecimal
              suffix="%"
              onChange={(v) => setCareFinancing({ annualRate: v })}
              helpText="Annual rate on care borrowing (not your other-debt rate on Situation)"
            />
            <NumberInput
              label="Percent of shortfall financed"
              value={plan.careFinancing.pctFinanced}
              allowDecimal
              suffix="%"
              onChange={(v) => setCareFinancing({ pctFinanced: v })}
              helpText="Share of each cash shortfall added to care debt after liquid is exhausted"
            />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-display uppercase tracking-wide text-lg font-normal">Rental assumptions</h2>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <NumberInput label="Occupancy rate" value={plan.rental.occupancy} allowDecimal suffix="%" onChange={(v) => setRental({ occupancy: v })} />
            <NumberInput label="Management fee" value={plan.rental.managementFee} allowDecimal suffix="%" onChange={(v) => setRental({ managementFee: v })} />
            <NumberInput
              label="Tax / insurance"
              value={plan.rental.taxInsurance}
              allowDecimal
              suffix="%"
              onChange={(v) => setRental({ taxInsurance: v })}
              helpText="% of home value each year"
            />
            <NumberInput
              label="Maintenance"
              value={plan.rental.maintenance}
              allowDecimal
              suffix="%"
              onChange={(v) => setRental({ maintenance: v })}
              helpText="% of home value each year"
            />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-display uppercase tracking-wide text-lg font-normal">Economics</h2>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <NumberInput label="Income growth" value={plan.economics.incomeGrowth} allowDecimal suffix="%" onChange={(v) => setEconomics({ incomeGrowth: v })} />
            <NumberInput label="Inflation" value={plan.economics.inflation} allowDecimal suffix="%" onChange={(v) => setEconomics({ inflation: v })} />
            <NumberInput label="Investment return" value={plan.economics.investmentReturn} allowDecimal suffix="%" onChange={(v) => setEconomics({ investmentReturn: v })} />
            <NumberInput label="Home appreciation" value={plan.economics.homeAppreciation} allowDecimal suffix="%" onChange={(v) => setEconomics({ homeAppreciation: v })} />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-display uppercase tracking-wide text-lg font-normal">Transaction defaults</h2>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <NumberInput
              label="Home selling costs"
              value={plan.sellingCostPct}
              allowDecimal
              suffix="%"
              onChange={setSellingCostPct}
              helpText="Commission plus holding and repairs. Used in every sale."
            />
          </div>
        </CardBody>
      </Card>
    </div>
  );
}