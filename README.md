Summary
=======

 Product  | D-portal  
--- | --- 
Description | Search IATI data on development and humanitarian activities on specific events or themes more easily on d-portal.
Website | https://d-portal.org 
Related | None: d-portal is a standalone product
Documentation | https://d-portal.org/faq.html
Technical Issues | See [issues](#issues)
Support | https://iatistandard.org/en/guidance/get-support/
 

Issues
===================
Please be aware that we use Github Issues for **discussion** and not every issue represents a bug.  
If you have any questions about d-portal, please raise an [*issue*](https://github.com/devinit/D-Portal/issues/new). We very much welcome comments and feedback!


![d-portal logo](https://raw.githubusercontent.com/devinit/D-Portal/master/ctrack/art/dp_git_logo.460.png)
 
Search IATI data on development and humanitarian activities on specific events or themes more easily on d-portal.

Visit the site at http://d-portal.org/

**We are currently in BETA. While d-portal is publicly available, it is not considered finished. You may experience bugs and missing features, but that is why we need your feedback and support.**


Features
===================

- Explore IATI data for both countries and publishers.
- **Updates everyday GMT +0 with new data from the IATI Registry.**
- [DStore](https://github.com/devinit/D-Portal/tree/master/dstore) is an
 optimized nodejs + PostgreSQL + SQLite database for use in real time queries.
- [Q](https://github.com/devinit/D-Portal/blob/master/documents/dstore_q.md) allows queries via simple but complex filters.
- [SAVi](https://github.com/devinit/D-Portal/blob/master/documents/savi.md) xml simplifies IATI xml to aid legibility for casual users.
- [Localization](https://github.com/devinit/D-Portal/blob/master/documents/translations.md) ready means adding translations of different languages a breeze.
- [Themeing](https://github.com/devinit/D-Portal/blob/master/documents/customisation.md) options for customised versions of d-portal.
- [Chart.js](https://github.com/devinit/D-Portal/blob/master/documents/customisation.md#chartjs) for fully customisable graphs.
- [Generator](https://github.com/devinit/D-Portal/blob/master/documents/ctrack_generator.md) allows easy embedding of IATI content in blog posts and websites.
- [Dash](https://github.com/devinit/D-Portal/blob/master/documents/dash.md) explores the *gaps*, highlights quality of data being published and displayed on d-portal.org
- Easily create [news posts](https://github.com/devinit/D-Portal/blob/master/documents/dstore_blog.md) using Markdown.
- [Install](https://github.com/devinit/D-Portal/blob/master/documents/ctrack_localtest.md) your own d-portal.
- [Sitemap](https://github.com/devinit/D-Portal/blob/master/documents/sitemap.md) of the site.
- Open source with [The MIT License](http://opensource.org/licenses/MIT).


Running it locally
===================

You need Node 23 or newer. With [nvm](https://github.com/nvm-sh/nvm), `nvm install` installs and switches to the version in `.nvmrc`, the one the servers and CI use.

```bash
	git clone https://github.com/IATI/D-Portal
	cd D-Portal
	nvm install
	npm install
	npm test
```

`npm install` also runs `bin/seed`. The data the live site downloads every night is no longer kept in git: the dataset list, publishers' names and the code lists. `bin/seed` copies starter versions of those files from `dstore/json-seed` and `dflat/json-seed` into place, which is enough to build, test and run the site. `bin/fetch` downloads current versions.

To run the site at http://localhost:1408/, it needs a database with some IATI data in it.

**The database.** Locally this is a SQLite file, `dstore/db/dstore.sqlite`, so there is nothing to install. The live site uses PostgreSQL instead, chosen by setting `DSTORE_PG` (see `dstore/js/argv.js`). The two don't behave quite the same: some `/q` query filters only work on PostgreSQL, and on SQLite they are silently ignored.

Create the database and load the IATI example activity:

```bash
	mkdir -p dstore/db dstore/cache
	dstore/dstore init
	dstore/dstore index
	dstore/dstore analyze
	dstore/dstore import $PWD/test/fixtures/activity-standard-example-annotated.xml
```

Then start the server:
```bash
	./start
```

`./start` rebuilds the site as you edit it. Create the database before starting the server, or restart the server afterwards.


Directory Structure
===================

[/dstore](https://github.com/devinit/D-Portal/tree/master/dstore) contains server side javascript for xml manipulation and 
parsing of iati data.  See the README in that directory for more information. This is needed to run the Q queries on your own host.

[/dstore/csv](https://github.com/devinit/D-Portal/tree/master/dstore/csv) contains public spreadsheets (csv) including CRS data that is manually provided and updated yearly. See the README in that directory for more information.

[/ctrack](https://github.com/devinit/D-Portal/tree/master/ctrack) contains client side javascript and css for displaying information direct from the datastore in browser. See the README in that directory for more information. This is needed to build and deploy a customized d-portal browser tool.

[/dportal](https://github.com/devinit/D-Portal/tree/master/dportal) contains javascript that builds the static information and 
example site you will find deployed at http://d-portal.org/ 

[/bin](https://github.com/devinit/D-Portal/tree/master/bin) contains helper scripts.

[/documents](https://github.com/devinit/D-Portal/tree/master/documents) contains some documentation.


Updates
===================

d-portal.org is currently being developed and designed so things are constantly changing. Thank you for your patience and understanding.

If you have a suggestion or feedback, or would just like to partake in discussions on d-portal, join in by creating a new issue [here](https://github.com/devinit/D-Portal/issues).

If you are interested in finding out more or part-funding d-portal, please contact support@iatistandard.org


Database Logs
===================

We are tracking the nightly imports of IATI data being published to d-portal.org [here](https://github.com/xriss/D-Portal-Logs).

Service status on [Uptime Robot](https://stats.uptimerobot.com/8MWyWsgj7).
