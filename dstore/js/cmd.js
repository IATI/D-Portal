#!/usr/bin/env node
// Copyright (c) 2014 International Aid Transparency Initiative (IATI)
// Licensed under the MIT license whose full text can be found at http://opensource.org/licenses/MIT

// we expect dstore to be the current directory when this cmd is run
// as we will be creating db/cache directories there

const cmd={}
export default cmd

import * as fs from "fs"
import * as util from "util"
import * as path from "path"

import express      from "express"
import minimist     from "minimist"
import dstore_argv  from "./argv.js"

var app = express();

var ls=function(a) { console.log(util.inspect(a,{depth:null})); }

// global.argv
let argv=minimist(process.argv.slice(2))
global.argv=argv
dstore_argv.parse(argv)

// "fetch crs" converts the committed CRS CSVs, using the names in json/iati_codes.json
if( argv._[0]=="fetch" && argv._[1]=="crs" )
{
	const iati_codes = (await import("./iati_codes.js")).default
	const codes = await import("../json/iati_codes.json", { with:{ type:"json" } }).catch(function(e)
	{
		if( e.code=="ERR_MODULE_NOT_FOUND" )
		{
			console.error("dstore fetch crs needs json/iati_codes.json, run \"dstore fetch\" first")
		}
		console.error(e.message)
		process.exit(1)
	})
	await iati_codes.fetch_crs(codes.default)
	process.exit()
}

// fetch creates the json files that the modules below import, so run it first without them
if( argv._[0]=="fetch" )
{
	const iati_codes = (await import("./iati_codes.js")).default
	console.log("fetching")
	try{
		await iati_codes.fetch({ force:argv.force });
	}catch(e){
		console.error("dstore fetch failed, json files left unchanged")
		console.error(e)
		process.exit(1);
	}
	process.exit();
}

//we must choose a backend before importing these
const dstore_db    = (await import("./dstore_db.js")).default
const dstore_cache = (await import("./dstore_cache.js")).default
const dstore_stats = (await import("./dstore_stats.js")).default


	// make sure we have a db dir
	fs.mkdir("db",function(e){});

	//ls(argv)

	if( argv._[0]=="args" )
	{
		dstore_argv.print(argv)
		process.exit();
	}
	else
	if( argv._[0]=="init" )
	{
		await dstore_db.create_tables();
		process.exit();
	}
	else
	if( argv._[0]=="analyze" )
	{
		await dstore_db.analyze();
		process.exit();
	}
	else
	if( argv._[0]=="vacuum" )
	{
		await dstore_db.vacuum();
		process.exit();
	}
	else
	if( argv._[0]=="index" )
	{
		await dstore_db.create_indexes(argv._[1]); // add indexes to previously inserted data
		process.exit();
	}
	else
	if( argv._[0]=="unindex" )
	{
		await dstore_db.delete_indexes(); // remoce indexes from previously inserted data
		process.exit();
	}
	else
	if( argv._[0]=="check" )
	{
		await dstore_db.create_tables({do_not_drop:true});
		process.exit();
	}
	else
	if( argv._[0]=="dump" )
	{
		await dstore_db.dump_tables();
		process.exit();
	}
	else
	if( argv._[0]=="fake" )
	{
		await dstore_db.fake_trans(); // create fake transactions
		process.exit();
	}
	else
	if( argv._[0]=="augment" )
	{
		await dstore_db.augment_related(); // create related
		process.exit();
	}
	else
	if( argv._[0]=="cache" )
	{
		await dstore_cache.cmd(argv);
		process.exit();
	}
	else
	if( argv._[0]=="exs" )
	{
// we now use freechange for exchange so this has been removed
		process.exit();
	}
	else
	if( argv._[0]=="import" )
	{
		await dstore_cache.import_xmlfile( argv._[1] );
		process.exit();
	}
	else
	if( argv._[0]=="stats" )
	{
		await dstore_stats.cmd(argv);
		process.exit();
	}

	// help text
	console.log(
		"\n"+
		">	dstore init \n"+
		"Reset or create database (remove all data).\n"+
		"\n"+
		">	dstore analyze \n"+
		"Tell database to analyze itself.\n"+
		"\n"+
		">	dstore vacuum \n"+
		"Tell database to vacuum itself.\n"+
		"\n"+
		">	dstore index \n"+
		"Create any missing indexs.\n"+
		"\n"+
		">	dstore unindex \n"+
		"Remove all indexs.\n"+
		"\n"+
		">	dstore check \n"+
		"Make sure all expected rows and tables are present (live update of structure).\n"+
		"\n"+
		">	dstore fake \n"+
		"Create fake transactions for publishers who do not report any D+E transaction types.\n"+
		"\n"+
		">	dstore augment \n"+
		"Cleanup and create related links that are not explicitly listed in a project.\n"+
		"\n"+
		">	dstore cache \n"+
		"Print cache related commands, run this for more help.\n"+
		"\n"+
		">	dstore fetch \n"+
		"Fetch and update code lists.\n"+
		"--force to accept a large fall in datasets or publishers since the last fetch.\n"+
		"\n"+
		">	dstore fetch crs \n"+
		"Convert the OECD CRS figures in csv/crs_<year>.csv and crs_<year>_sectors.csv\n"+
		"into json/, after updating those files. The nightly fetch does not do this.\n"+
		"It uses the CRS donor and country names in json/iati_codes.json, so if\n"+
		"csv/crs_funders.csv or crs_countries.csv changed, run \"dstore fetch\" first.\n"+
		"\n"+
		">	dstore import data.xml \n"+
		"Import data from an iati xml file.\n"+
		"\n"+
		">	dstore stats \n"+
		"Dump database stats.\n"+
		"\n"+
		"\n"+
	"");
