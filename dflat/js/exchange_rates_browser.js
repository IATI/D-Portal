// Copyright (c) 2026 International Aid Transparency Initiative (IATI)
// Licensed under the MIT license whose full text can be found at http://opensource.org/licenses/MIT

// The browser version of exchange_rates.js, which webpack uses in its place
// (package.json "browser"). The rates are bundled at build time, from
// EXCHANGE_DATA_DIR when it is set (see exchange_rates_webpack.cjs).

const exchange_rates={}
export default exchange_rates

import freechange_month from "freechange/month.js"

exchange_rates.load_month=function()
{
	return freechange_month
}
