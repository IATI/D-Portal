// Copyright (c) 2026 International Aid Transparency Initiative (IATI)
// Licensed under the MIT license whose full text can be found at http://opensource.org/licenses/MIT

// A webpack plugin that bundles the exchange rates in EXCHANGE_DATA_DIR in
// place of the pinned freechange package's own copy, so the nightly build
// picks up the rates box/cron-freechange downloads. Without the variable the
// package's copy is bundled, as before.

const path=require("path")
const webpack=require("webpack")

module.exports=function exchange_rates_plugin(rates_dir=process.env.EXCHANGE_DATA_DIR)
{
	if(rates_dir)
	{
		// the folder may not have been set up yet; seed it as the server would
		require("./exchange_rates.js").default.choose_dir(rates_dir)
	}

	// freechange's month.js and year.js require ./json/usd_to_xxx_by_<month|year>.json
	return new webpack.NormalModuleReplacementPlugin(/^\.\/json\/usd_to_xxx_by_(month|year)\.json$/, function(resource)
	{
		if(!rates_dir) { return }
		if(path.basename(resource.context)!="freechange") { return }
		resource.request=path.join(rates_dir, path.basename(resource.request))
	})
}
