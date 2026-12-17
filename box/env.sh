
export DSTORE_PG="postgres:///"
export DSTORE_PGRO="postgres://readonly:secret@localhost:5432/"
export PGUSER="vagrant"
export PGPASS="vagrant"
export PGDATABASE="dstore"
export PGHOST="/var/run/postgresql"
export PAGER=
# exchange rates, outside the checkout (/home/ctrack/exchange on the servers,
# which run as ctrack); box/cron-freechange refreshes them weekly
export EXCHANGE_DATA_DIR="$HOME/exchange"
#export GITCRON="PUSH" #read and write git cronjobs


# use env.local.sh to override the above with local values


if test -f "/dportal/box/env.local.sh"; then

source "/dportal/box/env.local.sh"

fi
