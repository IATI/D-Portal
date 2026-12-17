// dflat/js/exchange_rates.js reads the exchange rates from EXCHANGE_DATA_DIR,
// seeding the folder from the pinned freechange package when files are missing.

import { test, after } from "node:test"
import assert from "node:assert/strict"
import * as fs from "node:fs"
import * as os from "node:os"
import * as path from "node:path"

import exchange_rates from "../dflat/js/exchange_rates.js"

const scratch_dirs = []

after(function()
{
	for(const dir of scratch_dirs) { fs.rmSync(dir, { recursive: true, force: true }) }
})

const scratch_dir = function()
{
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dportal-exchange-"))
	scratch_dirs.push(dir)
	return dir
}

// a folder of rates, given as { filename: data }
const rates_dir = function(files)
{
	const dir = scratch_dir()
	for(const [filename, data] of Object.entries(files))
	{
		fs.writeFileSync(path.join(dir, filename), JSON.stringify(data))
	}
	return dir
}

// one US dollar buys 0.8 euros in January 2012, 0.75 on average over 2012
const month_rates = { "2012-01": { "USD": 1, "EUR": 0.8 } }
const year_rates = { "2012": { "USD": 1, "EUR": 0.75 } }

const package_text = function(filename)
{
	return fs.readFileSync(path.join(exchange_rates.package_dir, filename), "utf8")
}

test("seed copies every missing file into a new folder", function()
{
	const target = path.join(scratch_dir(), "exchange")

	const copied = exchange_rates.seed(target)

	assert.deepEqual(copied, exchange_rates.filenames)
	for(const filename of exchange_rates.filenames)
	{
		assert.equal(fs.readFileSync(path.join(target, filename), "utf8"), package_text(filename))
	}
	assert.deepEqual(fs.readdirSync(target).sort(), [...exchange_rates.filenames].sort())
})

test("seed leaves a file that is already there", function()
{
	const target = rates_dir({ "usd_to_xxx_by_month.json": month_rates })

	const copied = exchange_rates.seed(target)

	assert.deepEqual(copied, ["usd_to_xxx_by_year.json"])
	assert.deepEqual(JSON.parse(fs.readFileSync(path.join(target, "usd_to_xxx_by_month.json"), "utf8")), month_rates)
})

test("seed copies nothing when every file is there", function()
{
	const target = rates_dir({ "usd_to_xxx_by_month.json": month_rates, "usd_to_xxx_by_year.json": year_rates })

	assert.deepEqual(exchange_rates.seed(target), [])
})

test("without a folder, the package's own data is used", function()
{
	assert.equal(exchange_rates.choose_dir(undefined), exchange_rates.package_dir)
	assert.equal(exchange_rates.choose_dir(""), exchange_rates.package_dir)
})

test("load_month converts with the folder's rates", function()
{
	const target = rates_dir({ "usd_to_xxx_by_month.json": month_rates, "usd_to_xxx_by_year.json": year_rates })

	const converter = exchange_rates.load_month(target)

	assert.equal(converter.by_date(100, "EUR", "USD", "2012-01-15"), 125)
})

test("load_month seeds an empty folder, then converts as the package's data does", function()
{
	const target = scratch_dir()

	const converter = exchange_rates.load_month(target)
	const package_converter = exchange_rates.load_month(exchange_rates.package_dir)

	assert.deepEqual(fs.readdirSync(target).sort(), [...exchange_rates.filenames].sort())
	assert.equal(converter.by_date(100, "GBP", "USD", "2020-06-15"), package_converter.by_date(100, "GBP", "USD", "2020-06-15"))
})

test("load_month fails on a file that isn't JSON", function()
{
	const target = rates_dir({ "usd_to_xxx_by_year.json": year_rates })
	fs.writeFileSync(path.join(target, "usd_to_xxx_by_month.json"), "<html>Not Found</html>")

	assert.throws(function() { exchange_rates.load_month(target) }, /cannot parse/)
})

// ---------------------------------------------------------------- checks

const previous_table = {
	"2026-09": { "USD": 1, "GBP": 0.75, "EUR": 0.86 },
	"2026-10": { "USD": 1, "GBP": 0.76, "EUR": 0.87 },
}

// previous_table plus a new month, as a good download leaves it
const fresh_table = { ...previous_table, "2026-11": { "USD": 1, "GBP": 0.77, "EUR": 0.88 } }

test("a download that adds a month has no problems", function()
{
	assert.deepEqual(exchange_rates.table_problems(fresh_table, previous_table), [])
})

test("a first download, with nothing before it, has no problems", function()
{
	assert.deepEqual(exchange_rates.table_problems(fresh_table, {}), [])
})

test("unchanged rates have no problems", function()
{
	assert.deepEqual(exchange_rates.table_problems(previous_table, previous_table), [])
})

test("keys that aren't dates, as the real data has, are allowed", function()
{
	const table = { ...fresh_table, "undefined": { "USD": 1, "GBP": 0.7 } }

	assert.deepEqual(exchange_rates.table_problems(table, previous_table), [])
})

test("an empty table is a problem", function()
{
	assert.deepEqual(exchange_rates.table_problems({}, previous_table), ["it is empty"])
})

test("a rate that isn't a positive number is a problem", function()
{
	const table = { ...fresh_table, "2026-11": { "USD": 1, "GBP": 0, "EUR": "0.88", "JPY": null } }

	assert.deepEqual(exchange_rates.table_problems(table, previous_table), [
		"GBP is 0 on 2026-11",
		"EUR is \"0.88\" on 2026-11",
		"JPY is null on 2026-11",
	])
})

test("USD other than 1 is a problem", function()
{
	const table = { ...fresh_table, "2026-11": { "USD": 1.1, "GBP": 0.77 } }

	assert.deepEqual(exchange_rates.table_problems(table, previous_table), ["USD is 1.1, not 1, on 2026-11"])
})

test("a currency that disappears is a problem", function()
{
	const table = {
		"2026-09": { "USD": 1, "GBP": 0.75 },
		"2026-10": { "USD": 1, "GBP": 0.76 },
	}

	assert.deepEqual(exchange_rates.table_problems(table, previous_table), ["currencies lost: EUR"])
})

test("the latest GBP date moving backwards is a problem", function()
{
	// GBP lost for October: still present in September, so not "lost"
	const table = { ...previous_table, "2026-10": { "USD": 1, "EUR": 0.87 } }

	assert.deepEqual(exchange_rates.table_problems(table, previous_table), [
		"the latest GBP rate is for 2026-09, before the previous 2026-10",
	])
})

test("a future-dated record without GBP doesn't count as the latest date", function()
{
	// the real data has a 2027-03 record with only USD and ZWG
	const previous = { ...previous_table, "2027-03": { "USD": 1, "ZWG": 25 } }
	const fresh = { ...fresh_table, "2027-03": { "USD": 1, "ZWG": 25 } }

	assert.deepEqual(exchange_rates.table_problems(fresh, previous), [])
})

test("dir_problems passes a folder that only adds rates", function()
{
	const previous = rates_dir({ "usd_to_xxx_by_month.json": previous_table, "usd_to_xxx_by_year.json": { "2026": previous_table["2026-10"] } })
	const fresh = rates_dir({ "usd_to_xxx_by_month.json": fresh_table, "usd_to_xxx_by_year.json": { "2026": fresh_table["2026-11"] } })

	assert.deepEqual(exchange_rates.dir_problems(fresh, previous), [])
})

test("dir_problems reports a file that is missing or isn't JSON, by name", function()
{
	const previous = rates_dir({ "usd_to_xxx_by_month.json": previous_table, "usd_to_xxx_by_year.json": { "2026": previous_table["2026-10"] } })
	const fresh = rates_dir({})
	fs.writeFileSync(path.join(fresh, "usd_to_xxx_by_month.json"), "<html>Not Found</html>")

	const problems = exchange_rates.dir_problems(fresh, previous)

	assert.equal(problems.length, 2)
	assert.match(problems[0], /^usd_to_xxx_by_month\.json: Unexpected token/)
	assert.equal(problems[1], "usd_to_xxx_by_year.json: it is empty")
})
