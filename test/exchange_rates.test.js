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
