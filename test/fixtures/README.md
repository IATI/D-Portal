# Test fixtures

`activity-standard-example-annotated.xml` is IATI's example activity for
version 2.03 of the standard, unchanged, from
https://github.com/IATI/IATI-Extra-Documentation/blob/802936baa721749e59e2ded84a8a2eb97ddbc274/en/activity-standard/activity-standard-example-annotated.xml
(branch `version-2.03`, last changed 2020-01-07). The data is fictional.

`test/import.test.js` imports it, and its expected values are worked out
from this file. If you replace it, recheck them.

`dflat/test/` holds an older 2.01 copy of the same example; it is not used
by the tests.

`exchange/` holds exchange rates for `test/import.test.js`, which points
`EXCHANGE_DATA_DIR` at it so the weekly rate download can't change its
expected values. They are the real rates for January 2012 and 2014 (and
those years) from freechange 2.0.0's data, for USD, EUR, GBP and CAD only.
Keep both files, even though the expected values come from the monthly
rates. The import fills a missing file from the freechange package, as it
would a new server's folder, so a test run would leave an untracked copy of
the package's table here, and the tests would quietly depend on the
package's rates again.
