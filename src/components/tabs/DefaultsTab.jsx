import DefaultSlider from '../DefaultSlider.jsx';
import { Card, CardHeader, CardBody, Button } from '../ui/index.jsx';
import { yearsSkilledNursing } from '../../lib/care.js';
import {
  PLANNING_HORIZON_DEFAULT,
  PLANNING_HORIZON_MIN,
  PLANNING_HORIZON_MAX,
  DEFAULT_CARE_COSTS,
  DEFAULT_AGE_IN_PLACE,
  DEFAULT_CASITA,
  DEFAULT_RENTAL,
  DEFAULT_ECONOMICS,
  DEFAULT_CARE_FINANCING,
  DEFAULT_SELLING_COST_PCT,
  DEFAULT_SKILLED_SAVINGS_ANCHORS,
} from '../../state/defaults.js';

const SLIDER_GRID = 'grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-3';
const C = {
  forest: '#37543F',
  mustard: '#8E6F29',
  ink: '#4A5D6B',
  earth: '#545656',
};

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
    setHomeCareHours(plan.homeCareHours.map((row) => (row.year === year ? { ...row, hours } : row)));
  };

  const updateAnchor = (index, field, value) => {
    const next = age.skilledSavingsAnchors.map((row, i) => (i === index ? { ...row, [field]: value } : row));
    setAgeInPlace({ skilledSavingsAnchors: next });
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardBody className="bg-beigeLight py-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-sm text-brandBlack">
              Drag sliders to stress-test assumptions (about half to double the shipped default). Situation tab holds
              each family’s numbers.
            </p>
            <Button variant="danger" onClick={onReset} className="whitespace-nowrap text-sm py-1.5 px-3">
              Reset to defaults
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="py-2">
          <h2 className="font-display uppercase tracking-wide text-base font-normal">Planning horizon</h2>
        </CardHeader>
        <CardBody className="pt-2">
          <div className={SLIDER_GRID}>
            <DefaultSlider
              label="Total years"
              value={plan.careCosts.totalYears}
              defaultRef={PLANNING_HORIZON_DEFAULT}
              minOverride={PLANNING_HORIZON_MIN}
              maxOverride={PLANNING_HORIZON_MAX}
              integer
              color={C.forest}
              onChange={(v) => setCareCosts({ totalYears: v })}
            />
          </div>
          <p className="text-xs text-secondary mt-2">
            Skilled nursing after IL / AL: {yearsSkilledNursing(plan.careCosts)} years. Phase lengths on Scenarios.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="py-2">
          <h2 className="font-display uppercase tracking-wide text-base font-normal">Facility care costs</h2>
        </CardHeader>
        <CardBody className="pt-2">
          <div className={SLIDER_GRID}>
            <DefaultSlider
              label="Independent"
              value={plan.careCosts.independent}
              defaultRef={DEFAULT_CARE_COSTS.independent}
              kind="currency"
              color={C.forest}
              onChange={(v) => setCareCosts({ independent: v })}
            />
            <DefaultSlider
              label="Assisted"
              value={plan.careCosts.assisted}
              defaultRef={DEFAULT_CARE_COSTS.assisted}
              kind="currency"
              color={C.forest}
              onChange={(v) => setCareCosts({ assisted: v })}
            />
            <DefaultSlider
              label="Skilled"
              value={plan.careCosts.skilled}
              defaultRef={DEFAULT_CARE_COSTS.skilled}
              kind="currency"
              color={C.forest}
              onChange={(v) => setCareCosts({ skilled: v })}
            />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="py-2">
          <h2 className="font-display uppercase tracking-wide text-base font-normal">Age in place</h2>
        </CardHeader>
        <CardBody className="pt-2">
          <div className={SLIDER_GRID}>
            <DefaultSlider
              label="Hourly rate"
              value={age.hourlyCareRate}
              defaultRef={DEFAULT_AGE_IN_PLACE.hourlyCareRate}
              kind="currency"
              color={C.mustard}
              onChange={(v) => setAgeInPlace({ hourlyCareRate: v })}
            />
            <DefaultSlider
              label="Paid care start yr"
              value={age.paidCareStartYear}
              defaultRef={DEFAULT_AGE_IN_PLACE.paidCareStartYear}
              integer
              minFloor={1}
              maxCap={12}
              color={C.mustard}
              onChange={(v) => setAgeInPlace({ paidCareStartYear: v })}
            />
            <DefaultSlider
              label="Hrs/wk ramp start"
              value={age.hoursPerWeekAtCareStart}
              defaultRef={DEFAULT_AGE_IN_PLACE.hoursPerWeekAtCareStart}
              allowDecimal
              color={C.mustard}
              onChange={(v) => setAgeInPlace({ hoursPerWeekAtCareStart: v })}
            />
            <DefaultSlider
              label="Hrs/wk pre-skilled"
              value={age.hoursPerWeekPreSkilledMax}
              defaultRef={DEFAULT_AGE_IN_PLACE.hoursPerWeekPreSkilledMax}
              allowDecimal
              color={C.mustard}
              onChange={(v) => setAgeInPlace({ hoursPerWeekPreSkilledMax: v })}
            />
            <DefaultSlider
              label="Hrs/wk skilled max"
              value={age.hoursPerWeekSkilledMax}
              defaultRef={DEFAULT_AGE_IN_PLACE.hoursPerWeekSkilledMax}
              allowDecimal
              color={C.mustard}
              onChange={(v) => setAgeInPlace({ hoursPerWeekSkilledMax: v })}
            />
            <DefaultSlider
              label="Food (annual)"
              value={plan.casita.foodAnnual}
              defaultRef={DEFAULT_CASITA.foodAnnual}
              kind="currency"
              color={C.mustard}
              onChange={(v) => setCasita({ foodAnnual: v })}
            />
            <DefaultSlider
              label="Utilities (annual)"
              value={plan.casita.utilitiesAnnual}
              defaultRef={DEFAULT_CASITA.utilitiesAnnual}
              kind="currency"
              color={C.mustard}
              onChange={(v) => setCasita({ utilitiesAnnual: v })}
            />
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <Button
              variant={manualRamp ? 'outline' : 'default'}
              onClick={() => setAgeInPlace({ rampMode: 'even' })}
              className="text-sm py-1.5 px-3"
            >
              Even ramp
            </Button>
            <Button
              variant={manualRamp ? 'default' : 'outline'}
              onClick={() => setAgeInPlace({ rampMode: 'manual' })}
              className="text-sm py-1.5 px-3"
            >
              Manual hours
            </Button>
          </div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-secondary mt-4 mb-2">Skilled savings anchors</h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {age.skilledSavingsAnchors.map((row, index) => (
              <div key={index} className="border border-[#C8BCA6] rounded-md p-2 space-y-2">
                <DefaultSlider
                  label={`Hrs/wk ${index + 1}`}
                  value={row.hoursPerWeek}
                  defaultRef={DEFAULT_SKILLED_SAVINGS_ANCHORS[index].hoursPerWeek}
                  allowDecimal
                  color={C.mustard}
                  onChange={(v) => updateAnchor(index, 'hoursPerWeek', v)}
                />
                <DefaultSlider
                  label="Savings"
                  value={row.savings}
                  defaultRef={DEFAULT_SKILLED_SAVINGS_ANCHORS[index].savings}
                  kind="currency"
                  color={C.mustard}
                  onChange={(v) => updateAnchor(index, 'savings', v)}
                />
              </div>
            ))}
          </div>
          {manualRamp && (
            <>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-secondary mt-4 mb-2">Manual weekly hours</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {plan.homeCareHours.map((row) => (
                  <DefaultSlider
                    key={row.year}
                    label={row.year === plan.homeCareHours[plan.homeCareHours.length - 1].year ? `Yr ${row.year}+` : `Yr ${row.year}`}
                    value={row.hours}
                    defaultRef={DEFAULT_AGE_IN_PLACE.hoursPerWeekAtCareStart}
                    allowDecimal
                    color={C.mustard}
                    onChange={(v) => updateHours(row.year, v)}
                  />
                ))}
              </div>
              <div className="mt-2 max-w-xs">
                <DefaultSlider
                  label="Yr 1 care $"
                  value={plan.casita.homeCareYear1}
                  defaultRef={DEFAULT_CASITA.homeCareYear1}
                  kind="currency"
                  color={C.mustard}
                  onChange={(v) => setCasita({ homeCareYear1: v })}
                />
              </div>
            </>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="py-2">
          <h2 className="font-display uppercase tracking-wide text-base font-normal">Care financing</h2>
        </CardHeader>
        <CardBody className="pt-2">
          <p className="text-xs text-secondary mb-3">
            When liquid is gone, shortfall becomes care debt (default 100% financed).
          </p>
          <div className="grid grid-cols-2 gap-4 max-w-2xl">
            <DefaultSlider
              label="Care debt rate"
              value={plan.careFinancing.annualRate}
              defaultRef={DEFAULT_CARE_FINANCING.annualRate}
              kind="percent"
              allowDecimal
              color={C.ink}
              onChange={(v) => setCareFinancing({ annualRate: v })}
            />
            <DefaultSlider
              label="% financed"
              value={plan.careFinancing.pctFinanced}
              defaultRef={DEFAULT_CARE_FINANCING.pctFinanced}
              kind="percent"
              minFloor={0}
              maxCap={100}
              color={C.ink}
              onChange={(v) => setCareFinancing({ pctFinanced: v })}
            />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="py-2">
          <h2 className="font-display uppercase tracking-wide text-base font-normal">Rental assumptions</h2>
        </CardHeader>
        <CardBody className="pt-2">
          <div className={SLIDER_GRID}>
            <DefaultSlider
              label="Occupancy"
              value={plan.rental.occupancy}
              defaultRef={DEFAULT_RENTAL.occupancy}
              kind="percent"
              allowDecimal
              maxCap={100}
              color={C.ink}
              onChange={(v) => setRental({ occupancy: v })}
            />
            <DefaultSlider
              label="Mgmt fee"
              value={plan.rental.managementFee}
              defaultRef={DEFAULT_RENTAL.managementFee}
              kind="percent"
              allowDecimal
              maxCap={100}
              color={C.ink}
              onChange={(v) => setRental({ managementFee: v })}
            />
            <DefaultSlider
              label="Tax / ins"
              value={plan.rental.taxInsurance}
              defaultRef={DEFAULT_RENTAL.taxInsurance}
              kind="percent"
              allowDecimal
              color={C.ink}
              onChange={(v) => setRental({ taxInsurance: v })}
            />
            <DefaultSlider
              label="Maintenance"
              value={plan.rental.maintenance}
              defaultRef={DEFAULT_RENTAL.maintenance}
              kind="percent"
              allowDecimal
              color={C.ink}
              onChange={(v) => setRental({ maintenance: v })}
            />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="py-2">
          <h2 className="font-display uppercase tracking-wide text-base font-normal">Economics</h2>
        </CardHeader>
        <CardBody className="pt-2">
          <div className={SLIDER_GRID}>
            <DefaultSlider
              label="Income growth"
              value={plan.economics.incomeGrowth}
              defaultRef={DEFAULT_ECONOMICS.incomeGrowth}
              kind="percent"
              allowDecimal
              color={C.earth}
              onChange={(v) => setEconomics({ incomeGrowth: v })}
            />
            <DefaultSlider
              label="Inflation"
              value={plan.economics.inflation}
              defaultRef={DEFAULT_ECONOMICS.inflation}
              kind="percent"
              allowDecimal
              color={C.earth}
              onChange={(v) => setEconomics({ inflation: v })}
            />
            <DefaultSlider
              label="Invest return"
              value={plan.economics.investmentReturn}
              defaultRef={DEFAULT_ECONOMICS.investmentReturn}
              kind="percent"
              allowDecimal
              color={C.earth}
              onChange={(v) => setEconomics({ investmentReturn: v })}
            />
            <DefaultSlider
              label="Home apprec."
              value={plan.economics.homeAppreciation}
              defaultRef={DEFAULT_ECONOMICS.homeAppreciation}
              kind="percent"
              allowDecimal
              color={C.earth}
              onChange={(v) => setEconomics({ homeAppreciation: v })}
            />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="py-2">
          <h2 className="font-display uppercase tracking-wide text-base font-normal">Transaction</h2>
        </CardHeader>
        <CardBody className="pt-2">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-2xl">
            <DefaultSlider
              label="Selling costs"
              value={plan.sellingCostPct}
              defaultRef={DEFAULT_SELLING_COST_PCT}
              kind="percent"
              allowDecimal
              maxCap={25}
              color={C.forest}
              onChange={setSellingCostPct}
            />
          </div>
        </CardBody>
      </Card>
    </div>
  );
}