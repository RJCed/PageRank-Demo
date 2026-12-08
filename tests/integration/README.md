# Planned integration tests

Integration tests exercise the chain `service -> engine -> domain`, still in
Node: no DOM, no D3, no browser.

| Scenario | Modules under test | Expected |
| --- | --- | --- |
| Graph spec to scores | `graph-service`, `pagerank-service`, engine | A valid 6-8 page graph produces a probability vector and a ranking. |
| Three experiments end to end | `experiment-service`, engine, ranking | Baseline plus two modifications produce comparable results with identical options. |
| Dangling page end to end | graph, transition matrix, dangling policy, engine | A graph containing a page without outgoing links still yields a column-stochastic run. |
| Validation failure path | `graph-validation`, `graph-service` | An invalid spec surfaces `ERR_GRAPH_INVALID` with issue codes, not a stack trace. |

A DOM-level test (rendering a matrix, playing an animation) belongs here only
after phases 9-10, and needs `jsdom` or the Chrome DevTools MCP browser checks.
Do not add that dependency before there is something to render.
