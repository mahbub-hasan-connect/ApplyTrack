import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import { useState, type ChangeEvent } from 'react'
import { applicationsApi, offersApi } from '../api/endpoints'
import type { Offer } from '../api/types'
import { toNumber } from '../format'
import { BENEFITS, CURRENCIES, sameOptions } from '../labels'
import { ApplicationPicker, type PickedApplication } from './ApplicationPicker'
import { CheckField } from './CheckField'
import { FormDialog } from './dialogs'
import { SelectField } from './SelectField'
import { TwoColumns } from './ui'

interface Props {
  /** Leave it out to let the form ask for one of the choices. */
  applicationId?: string
  choices?: PickedApplication[]
  offer: Offer | null
  onClose: () => void
  onSaved: () => Promise<void>
}

/** Adds or edits the offer of an application. */
export function OfferDialog({ applicationId: given, choices = [], offer, onClose, onSaved }: Props) {
  const [applicationId, setApplicationId] = useState(given ?? '')
  // An application that is not in Offer yet moves there first, once.
  const [movedId, setMovedId] = useState<string | null>(null)
  const picked = choices.find((choice) => choice.id === applicationId)
  const mustMove = picked !== undefined && picked.status !== 'Offer' && movedId !== picked.id
  const [v, setV] = useState({
    monthlySalary: offer?.monthlySalary.toString() ?? '',
    yearlyBonus: offer?.yearlyBonus.toString() ?? '',
    currency: offer?.currency ?? 'BDT',
    startsOn: offer?.startsOn ?? '',
    decideBy: offer?.decideBy ?? '',
    pros: offer?.pros ?? '',
    cons: offer?.cons ?? '',
  })
  const [benefits, setBenefits] = useState(() => BENEFITS.map(([name]) => name).filter((name) => offer?.[name]))

  const set = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target
    setV((current) => ({ ...current, [name]: value }))
  }

  const save = async () => {
    const monthlySalary = toNumber(v.monthlySalary) ?? 0
    const yearlyBonus = toNumber(v.yearlyBonus) ?? 0
    if (Number.isNaN(monthlySalary) || Number.isNaN(yearlyBonus)) throw new Error('Salary and bonus must be numbers.')

    if (mustMove) {
      await applicationsApi.changeStatus(applicationId, { status: 'Offer' })
      setMovedId(applicationId)
    }
    const has = (name: (typeof BENEFITS)[number][0]) => benefits.includes(name)
    await offersApi.save(applicationId, {
      monthlySalary,
      yearlyBonus,
      currency: v.currency,
      startsOn: v.startsOn || null,
      decideBy: v.decideBy || null,
      hasHealthInsurance: has('hasHealthInsurance'),
      hasProvidentFund: has('hasProvidentFund'),
      hasPaidLeave: has('hasPaidLeave'),
      hasTransport: has('hasTransport'),
      hasLunch: has('hasLunch'),
      hasTrainingBudget: has('hasTrainingBudget'),
      hasFlexibleHours: has('hasFlexibleHours'),
      pros: v.pros || null,
      cons: v.cons || null,
    })
    await onSaved()
  }

  return (
    <FormDialog title={offer ? 'Edit offer' : 'Add offer'} submitLabel="Save" wide onSubmit={save} onClose={onClose}>
      {!given && <ApplicationPicker choices={choices} value={applicationId} onChange={setApplicationId} helperText={mustMove ? `Saving moves it from ${picked.status} to Offer.` : undefined} />}
      <TwoColumns>
        <TextField id="monthlySalary" name="monthlySalary" label="Monthly salary" required autoFocus={given !== undefined} value={v.monthlySalary} onChange={set} slotProps={{ htmlInput: { inputMode: 'decimal', maxLength: 16 } }} />
        <SelectField name="currency" label="Currency" options={sameOptions(CURRENCIES)} value={v.currency} onChange={set} />
        <TextField
          id="yearlyBonus"
          name="yearlyBonus"
          label="Yearly bonus"
          helperText="Festival bonus and other fixed yearly money"
          value={v.yearlyBonus}
          onChange={set}
          slotProps={{ htmlInput: { inputMode: 'decimal', maxLength: 16 } }}
        />
        <TextField id="decideBy" name="decideBy" label="Decide by" type="date" value={v.decideBy} onChange={set} />
        <TextField id="startsOn" name="startsOn" label="Start date" type="date" value={v.startsOn} onChange={set} />
      </TwoColumns>
      <Box role="group" aria-label="Benefits" sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' } }}>
        {BENEFITS.map(([name, label]) => (
          <CheckField
            key={name}
            label={label}
            checked={benefits.includes(name)}
            onChange={(checked) => setBenefits(checked ? [...benefits, name] : benefits.filter((b) => b !== name))}
          />
        ))}
      </Box>
      <TextField id="pros" name="pros" label="Pros" multiline minRows={2} value={v.pros} onChange={set} slotProps={{ htmlInput: { maxLength: 1000 } }} />
      <TextField id="cons" name="cons" label="Cons" multiline minRows={2} value={v.cons} onChange={set} slotProps={{ htmlInput: { maxLength: 1000 } }} />
    </FormDialog>
  )
}
