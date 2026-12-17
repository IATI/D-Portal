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


// The problems with fresh, a usd_to_xxx table ({date: {currency: units per
// US dollar}}), compared with previous, the table it is meant to replace.
// Downloads merge into the previous data, so nothing should be lost: every
// rate is a positive number, USD is 1, no currency disappears, and the
// latest GBP date doesn't move backwards. Returns [] if there are none.
exchange_rates.table_problems=function(fresh, previous)
{
	const problems=[]
	const dates=Object.keys(fresh)
	if(dates.length==0) { return ["it is empty"] }

	for(const date of dates)
	{
		const rates=fresh[date]
		if(rates.USD!==1) { problems.push(`USD is ${rates.USD}, not 1, on ${date}`) }
		for(const [currency, rate] of Object.entries(rates))
		{
			if(!(typeof rate=="number" && Number.isFinite(rate) && rate>0))
			{
				problems.push(`${currency} is ${JSON.stringify(rate)} on ${date}`)
			}
		}
	}

	const currencies=function(table) { return new Set(Object.values(table).flatMap(Object.keys)) }
	const fresh_currencies=currencies(fresh)
	const lost=[...currencies(previous)].filter(function(currency) { return !fresh_currencies.has(currency) })
	if(lost.length>0) { problems.push(`currencies lost: ${lost.join(", ")}`) }

	// the latest date with a GBP rate, ignoring keys that aren't dates
	const latest_gbp=function(table)
	{
		return Object.keys(table).filter(function(date) { return /^\d{4}/.test(date) && table[date].GBP!==undefined }).sort().at(-1)
	}
	const fresh_latest=latest_gbp(fresh)
	const previous_latest=latest_gbp(previous)
	if(previous_latest && !(fresh_latest>=previous_latest))
	{
		problems.push(`the latest GBP rate is for ${fresh_latest}, before the previous ${previous_latest}`)
	}

	return problems
}


// The problems with the rates in fresh_dir, compared with those in
// previous_dir, each prefixed with its file name. Includes any error
// freechange raises loading them. Returns [] if there are none.
exchange_rates.dir_problems=function(fresh_dir, previous_dir)
{
	const read_table=function(dir, filename)
	{
		const file=path.join(dir, filename)
		if(!fs.existsSync(file)) { return {} }
		return JSON.parse(fs.readFileSync(file, "utf8"))
	}

	const problems=[]
	for(const filename of exchange_rates.filenames)
	{
		try
		{
			const found=exchange_rates.table_problems(read_table(fresh_dir, filename), read_table(previous_dir, filename))
			problems.push(...found.map(function(problem) { return `${filename}: ${problem}` }))
		}
		catch(error)
		{
			problems.push(`${filename}: ${error.message}`)
		}
	}
	if(problems.length>0) { return problems }

	try
	{
		const usd=from_dir(fresh_dir, "month").by_date(1, "GBP", "USD")
		if(!(Number.isFinite(usd) && usd>0)) { problems.push(`1 GBP converts to ${usd} USD today`) }
	}
	catch(error)
	{
		problems.push(error.message)
	}
	return problems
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
