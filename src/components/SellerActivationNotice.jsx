import { formatMinorCurrency } from '../utils/currency'

export default function SellerActivationNotice({ config, market }) {
  const activation = config?.marketCode === market.code ? config : null
  if (activation?.sellerActivationRequired === false) {
    return <p>Creating a seller account is free.</p>
  }

  const amount = activation?.sellerActivationFeeMinor
    ? formatMinorCurrency(activation.sellerActivationFeeMinor, market.currency, market.locale)
    : null
  return (
    <p>
      Creating a seller account is free. {amount ? `Pay a one-time activation fee of ${amount}` : 'A one-time activation fee applies'} after verification, before your first product upload.
    </p>
  )
}
