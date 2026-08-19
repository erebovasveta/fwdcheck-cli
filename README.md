# fwdcheck-cli

`fwdcheck-cli` checks whether a local TCP forward is accepting connections and prints the round-trip time. It is a small learning project, so the code stays close to Node's `net` module and the command line is easy to follow.

## Quick start

```sh
git clone https://github.com/erebovasveta/fwdcheck-cli
cd fwdcheck-cli
node --experimental-strip-types src/cli.ts localhost:5432 --timeout 2
```

If the forward is healthy:

```text
localhost:5432 reachable in 3 ms
```

## Flags

| Flag | Default | What it does |
| --- | --- | --- |
| `target` | required | `host:port` pair, for example `localhost:5432` or `[::1]:5432`. |
| `--timeout` | `2` | Seconds to wait for the TCP connection. |
| `--attempts` | `1` | Number of checks to run one after another. |
| `--jsonl` | `false` | Emit one JSON object per line for scripts. |
| `--help` | | Print usage and exit. |

`--timeout` accepts decimals such as `0.5`. Values must be greater than zero.

## Output

Without `--jsonl`, each attempt prints a short human line. With `--jsonl`, the command writes JSON Lines so another tool can read the stream without parsing tables. A failed attempt still writes a result object and includes an `error` field.

```sh
node --experimental-strip-types src/cli.ts localhost:5432 --attempts 2 --jsonl
```

```text
{"event":"start","host":"localhost","port":5432,"attempts":2}
{"event":"result","host":"localhost","port":5432,"ok":true,"rttMs":4,"attempt":1}
{"event":"result","host":"localhost","port":5432,"ok":true,"rttMs":3,"attempt":2}
```

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Every attempt connected. |
| `1` | At least one attempt failed or timed out. |
| `2` | The arguments were invalid. |

## Tests

```sh
node --experimental-strip-types --test test/cli.test.ts
```

The tests start a tiny local server, so they do not need a real database or an external network.
