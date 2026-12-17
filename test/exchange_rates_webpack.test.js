// dflat/js/exchange_rates_webpack.cjs swaps the rates in EXCHANGE_DATA_DIR into
// the ctrack and SAVi bundles, by matching the paths freechange imports its data
// from. These build a small bundle with it, against the installed freechange, so
// a freechange release that moves its data fails here rather than quietly
// bundling the package's own rates.

import { test, after } from "node:test"
import assert from "node:assert/strict"
import * as fs from "node:fs"
import * as os from "node:os"
import * as path from "node:path"
import { createRequire } from "node:module"

const require = createRequire(import.meta.url)
const webpack = require("webpack")
const exchange_rates_plugin = require("../dflat/js/exchange_rates_webpack.cjs")

const root = path.resolve(import.meta.dirname, "..")
const package_json_dir = path.join(path.dirname(require.resolve("freechange/month.js")), "json")

// webpack reports real paths, and the temporary folder may be reached through a symlink
const scratch_dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "dportal-webpack-")))
after(function() { fs.rmSync(scratch_dir, { recursive: true, force: true }) })

const rates_dir = path.join(scratch_dir, "rates")
fs.mkdirSync(rates_dir)
fs.writeFileSync(path.join(rates_dir, "usd_to_xxx_by_month.json"), JSON.stringify({ "2012-01": { "USD": 1, "EUR": 0.8 } }))
fs.writeFileSync(path.join(rates_dir, "usd_to_xxx_by_year.json"), JSON.stringify({ "2012": { "USD": 1, "EUR": 0.75 } }))

// imports freechange as ctrack (year.js) and SAVi (month.js) do
fs.writeFileSync(path.join(scratch_dir, "entry.js"),
	'import month from "freechange/month.js"\nimport year from "freechange/year.js"\nexport { month, year }\n')

// the JSON files a bundle built with the plugin contains, by full path
const bundled_json = function(plugin_rates_dir)
{
	return new Promise(function(resolve, reject)
	{
		webpack({
			mode: "none",
			context: scratch_dir,
			entry: "./entry.js",
			target: "node",
			resolve: { modules: [path.join(root, "node_modules")] },
			output: { path: path.join(scratch_dir, "out"), filename: "bundle.js" },
			plugins: [exchange_rates_plugin(plugin_rates_dir)],
		}, function(err, stats)
		{
			if(err) { return reject(err) }
			if(stats.hasErrors()) { return reject(new Error(stats.toString("errors-only"))) }
			const json_files = [...stats.compilation.modules]
				.map(function(module) { return module.resource })
				.filter(function(resource) { return resource && resource.endsWith(".json") })
			resolve(json_files.sort())
		})
	})
}

test("the bundle has the rates from the folder, not the package's", async function()
{
	assert.deepEqual(await bundled_json(rates_dir), [
		path.join(rates_dir, "usd_to_xxx_by_month.json"),
		path.join(rates_dir, "usd_to_xxx_by_year.json"),
	])
})

test("without a folder, the bundle has the package's own rates", async function()
{
	assert.deepEqual(await bundled_json(undefined), [
		path.join(package_json_dir, "usd_to_xxx_by_month.json"),
		path.join(package_json_dir, "usd_to_xxx_by_year.json"),
	])
})
