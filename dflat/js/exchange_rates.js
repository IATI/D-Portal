// Copyright (c) 2026 International Aid Transparency Initiative (IATI)
// Licensed under the MIT license whose full text can be found at http://opensource.org/licenses/MIT

// Exchange rates for Node, read from the folder named by EXCHANGE_DATA_DIR,
// which box/cron-freechange refreshes weekly. Browser bundles get
// exchange_rates_browser.js in its place (package.json "browser").

const exchange_rates={}
export default exchange_rates

import * as fs   from "fs"
import * as path from "path"
import { createRequire } from "module"

const require = createRequire(import.meta.url)
const { from_dir } = require("freechange/from_dir.js")

// the pinned freechange package's own copy of the data
exchange_rates.package_dir=path.join(path.dirname(require.resolve("freechange/package.json")), "json")

// the files D-Portal reads: monthly rates, and yearly rates for dates the
// monthly ones don't cover
exchange_rates.filenames=["usd_to_xxx_by_month.json", "usd_to_xxx_by_year.json"]


// Copy each of exchange_rates.filenames that rates_dir lacks from seed_dir,
// creating rates_dir if needed, so a new server works before its first
// download. Each copy is renamed into place, so a reader never sees half a
// file. Returns the names copied.
exchange_rates.seed=function(rates_dir, seed_dir=exchange_rates.package_dir)
{
	fs.mkdirSync(rates_dir, { recursive: true })
	const copied=[]
	for(const filename of exchange_rates.filenames)
	{
		const target=path.join(rates_dir, filename)
		if(fs.existsSync(target)) { continue }
		const temp=`${target}.tmp-${process.pid}`
		fs.copyFileSync(path.join(seed_dir, filename), temp)
		fs.renameSync(temp, target)
		copied.push(filename)
	}
	return copied
}


// The folder to read rates from: rates_dir, seeded first if it lacks any
// files, or the package's own data when rates_dir is unset.
exchange_rates.choose_dir=function(rates_dir)
{
	if(!rates_dir) { return exchange_rates.package_dir }
	const copied=exchange_rates.seed(rates_dir)
	if(copied.length>0)
	{
		console.log(`exchange rates: copied ${copied.join(", ")} into ${rates_dir} from ${exchange_rates.package_dir}`)
	}
	return rates_dir
}


// converters already loaded, by folder, so dstore and dflat share one
const month_converters=new Map()

// A freechange converter using the monthly and yearly rates, loaded once per
// process. Throws if the files can't be read or parsed.
exchange_rates.load_month=function(rates_dir=process.env.EXCHANGE_DATA_DIR)
{
	const dir=exchange_rates.choose_dir(rates_dir)
	if(!month_converters.has(dir))
	{
		month_converters.set(dir, from_dir(dir, "month"))
	}
	return month_converters.get(dir)
}
