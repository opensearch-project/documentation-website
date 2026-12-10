---
layout: default
title: Automatic processing based on index mappings
nav_order: 30
has_children: false
parent: Modifying searches
---

# Automatic processing based on index mappings
**Introduced 3.11**
{: .label .label-purple }

The plugin extension point that index-aware search request processors use is experimental, so the behavior described on this page may change in future versions. For updates on the progress of the feature or to leave feedback, see the associated [GitHub issue](https://github.com/opensearch-project/OpenSearch/issues/23569).
{: .warning}

Some plugins change a search request based on how the indexes that the request targets map their fields. For example, a plugin can rewrite a `match` query on a field differently for each index, depending on that field's mapping in the index. These _index-aware search request processors_ are registered by plugins and run automatically on searches, so you don't need to add them to a [search pipeline]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/) or attach them to a request. They run on the coordinating node after any request processors in the search pipeline.

OpenSearch itself doesn't include any index-aware search request processors. If no installed plugin registers one, searches are unaffected. Each plugin that provides a processor documents what the processor does, how you enable it for a field or an index (typically using a parameter in the field mapping), and how to turn it off.

## Existing implementations

{% comment %}
TODO: Confirm the processor name, trigger condition, and description, and add the link, once the neural-search
semantic field rewrite PR merges.
{% endcomment %}

The following table lists the plugins that provide index-aware search request processors.

| Plugin | Trigger condition | Description |
| :--- | :--- | :--- |
| [Neural Search]({{site.url}}{{site.baseurl}}/vector-search/) | A search request contains a `match` query on a field that a target index maps as a [`semantic`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/semantic/) field. | Rewrites the `match` query into a `neural` query that uses the `semantic` field's configured model. The decision is made separately for each target index, so a search on an alias can run a `neural` query on indexes that map the field as `semantic` and the original `match` query on the others. |

## Comparison with search pipelines

Index-aware search request processors are similar to [search request processors]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/search-processors/#search-request-processors) in a search pipeline and to [system-generated search processors]({{site.url}}{{site.baseurl}}/search-plugins/modifying-searches/automatic-processing/). The main difference is when they run. A search pipeline runs before OpenSearch resolves aliases, wildcards, and data streams to concrete indexes, so a pipeline processor sees only the request. An index-aware processor runs after index resolution and receives each target index's metadata and mappings. This lets it make a different decision for each index in an alias or a multi-index search.

The following table compares the three types of request processing.

| Feature | Search pipeline request processor | System-generated search request processor | Index-aware search request processor |
| :--- | :--- | :--- | :--- |
| Provided by | OpenSearch or a plugin | OpenSearch or a plugin | A plugin |
| Configured by | You, in a search pipeline | OpenSearch, based on the request contents | The plugin, typically based on index mappings |
| Enabled by | Specifying the pipeline in the request or as the index default pipeline | The `cluster.search.enabled_system_generated_factories` setting | Installing the plugin. The plugin can provide its own setting to turn the processor off. |
| Has access to target index mappings | No | No | Yes, for each target index |
| Skipped when `search_pipeline` is `_none` | Yes | No | No |
| Runs when a search targets indexes with different default pipelines | No, unless the request specifies a pipeline | Yes | Yes |
| Processes search responses | Search pipelines also support response processors | System-generated response processors also exist | No. Only requests are processed. |

## How processors run

When a search request reaches the coordinating node, OpenSearch processes it in the following order:

1. Action filters run. This is where the Security plugin authorizes the request.
1. The request's search pipeline request processors run, if any.
1. OpenSearch resolves the request's aliases, wildcards, date math, and data streams to concrete local indexes and runs each registered index-aware search request processor in turn. Processors run in the order in which their plugins register them. Each processor receives the request as left by the search pipeline and by the processors before it.
1. OpenSearch rewrites the query and sends it to the shards as though you had written the request in its processed form.

An index-aware processor can change any part of the request body, such as the query, `size`, or aggregations.

## Searches that are processed

Index-aware search request processors run for the following requests:

- Searches using the `_search` endpoint.
- Each search in a [multi-search]({{site.url}}{{site.baseurl}}/api-reference/search-apis/multi-search/) (`_msearch`) request. Each search is processed separately.
- [Count]({{site.url}}{{site.baseurl}}/api-reference/search-apis/count/) (`_count`) requests, which run as searches that return no hits.
- Searches using a [point in time (PIT)]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/point-in-time/). The processor receives the indexes that the PIT was created on.
- The searches that [reindex]({{site.url}}{{site.baseurl}}/api-reference/document-apis/reindex/), [update by query]({{site.url}}{{site.baseurl}}/api-reference/document-apis/update-by-query/), and [delete by query]({{site.url}}{{site.baseurl}}/api-reference/document-apis/delete-by-query/) operations run, including each slice of a sliced operation. For more information, see [Reindex and by-query operations](#reindex-and-by-query-operations).
- Searches on system indexes.

Index-aware search request processors don't run for the following requests:

- [Cross-cluster searches]({{site.url}}{{site.baseurl}}/search-plugins/cross-cluster-search/). If a search targets any index on a remote cluster, no processor runs on the local or remote cluster, including for the local indexes in the same request.
- Searches that a processor issues to collect information for its own decision.
- Searches that OpenSearch runs as part of an already processed search, such as the per-group search that retrieves [inner hits for collapsed results]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/collapse-search/).
- Requests that create a PIT. Searches that use the PIT are processed.
- Searches whose index expression matches no local index.
- Requests to other endpoints that parse a query, such as the [Explain API]({{site.url}}{{site.baseurl}}/api-reference/search-apis/explain/) and the [Validate Query API]({{site.url}}{{site.baseurl}}/api-reference/search-apis/validate/). These endpoints use the query as you wrote it, so their results can differ from those of a `_search` request with the same query.

## Indexes that map a field differently

A search on an alias, a wildcard, or a list of indexes can target indexes that map the same field differently or don't all contain the field. OpenSearch sends one query to all target indexes, so a processor that rewrites a query for some indexes but not others limits each rewritten clause to the indexes it applies to by using a filter on the [`_index`]({{site.url}}{{site.baseurl}}/mappings/metadata-fields/index-metadata/) field.

For example, suppose the `products` alias points to the `products-a` and `products-b` indexes and a plugin's processor is enabled for the `brand` field in `products-a` only. You send the following request:

```json
GET /products/_search
{
  "query": {
    "match": {
      "brand": "tv"
    }
  }
}
```
{% include copy-curl.html %}

The processor could rewrite the query so that only `products-a` runs the rewritten clause, while every other index runs your original query:

```json
{
  "query": {
    "bool": {
      "should": [
        {
          "bool": {
            "filter": [ { "terms": { "_index": [ "products-a" ] } } ],
            "must": [
              {
                "bool": {
                  "should": [
                    { "match": { "brand": { "query": "tv", "boost": 2 } } },
                    { "match": { "brand": "television" } }
                  ]
                }
              }
            ]
          }
        },
        {
          "bool": {
            "must_not": [ { "terms": { "_index": [ "products-a" ] } } ],
            "must": [ { "match": { "brand": "tv" } } ]
          }
        }
      ],
      "minimum_should_match": 1
    }
  }
}
```

Each processor decides how to handle indexes that disagree. Depending on the plugin, a processor might rewrite the query per index as in the preceding example, leave the request unchanged unless all target indexes agree, or fail the search. If different indexes run different kinds of queries, the relevance scores of their documents may not be directly comparable.

## Dotted field names

A processor resolves a field name the same way a query does. For a dotted name such as `user.name`, a processor finds the field whether the index maps it as a `name` property inside a `user` object field or as a single field named `user.name` in an object that has [`disable_objects`]({{site.url}}{{site.baseurl}}/mappings/mapping-parameters/disable-objects/) enabled. Field aliases and multi-fields are also resolved.

For example, the following index uses `disable_objects`, so `user.name` is a single field whose name contains a dot:

```json
PUT /products-c
{
  "mappings": {
    "disable_objects": true,
    "properties": {
      "user.name": {
        "type": "text"
      }
    }
  }
}
```
{% include copy-curl.html %}

A processor that acts on queries on `user.name` processes a `match` query on `user.name` for this index the same way it would for an index that maps `user` as an object field containing `name`. Because each target index is resolved separately, a search on an alias over both kinds of indexes is processed correctly for each index.

## Reindex and by-query operations

The search behind a reindex, update by query, or delete by query operation selects the documents that the operation copies, updates, or deletes. Because index-aware processors run for these searches, the operation acts on the same documents that a `_search` request with the same query returns, including any changes a processor makes to the query.

A processor whose rewrite changes which documents a query matches, not only how they are scored, can therefore change which documents a delete by query operation deletes. Each processor decides whether to process these searches. Before you run a reindex or by-query operation on an index that uses an index-aware processor, check the plugin's documentation, or run a `_search` request with the same query to confirm the documents that the operation selects.
{: .important}

## Failures

If a processor fails, the search fails with the processor's error and OpenSearch does not run the remaining processors or the search. This happens regardless of the [`allow_partial_search_results`]({{site.url}}{{site.baseurl}}/api-reference/search-apis/search/#query-parameters) setting because running the search without the processor could return results for a different question than the one the index is configured to answer.

A processor can choose to degrade instead of failing, for example, by leaving part of the query unchanged when a resource it depends on is unavailable and the request allows partial results. Check the plugin's documentation for how its processor handles failures.

## Security

Index-aware search request processors run after the [Security plugin]({{site.url}}{{site.baseurl}}/security/) authorizes the request:

- A request that the Security plugin rejects never reaches a processor.
- A processor receives only the indexes that remain after authorization.
- [Document-level security]({{site.url}}{{site.baseurl}}/security/access-control/document-level-security/) restrictions and alias filters continue to apply to the processed query.
- By default, searches and other requests that a processor issues run with your permissions.

A processor receives the full mappings of each target index, including fields hidden from you by [field-level security]({{site.url}}{{site.baseurl}}/security/access-control/field-level-security/). Field-level security still applies to the search results.

## Consistency during mapping and alias changes

A processor bases its decision on the indexes and mappings in the cluster state at the moment it runs. OpenSearch does not hold that state fixed for the rest of the search: the coordinating node resolves the target indexes again before it sends the search to the shards, and each data node runs the query against the mappings it has applied. A processor's decision is therefore eventually consistent with the cluster state.

In practice, a search that runs while an index's mapping is being updated, an alias is being moved to a different index, or an index matching a wildcard is being created or deleted can be processed based on the previous state. Searches that start after the change is applied are processed based on the new state.

## Settings

OpenSearch caches the parsed field mappings that processors read on each node. Configure the cache size using the following static setting in `opensearch.yml`:

- `search.index_aware_search_request_processors.mapping_cache.size` (Static, string): The maximum heap memory that the cache of parsed index mappings can use on a node, either as an absolute value (for example, `64mb`) or as a percentage of the heap (for example, `1%`). When the cache is full, OpenSearch evicts the least recently used index mapping. Set this value to `0` to disable the cache. Default is `1%`.

OpenSearch does not provide a setting that turns off all index-aware search request processors. To turn off a specific processor, use the setting or mapping parameter that its plugin provides, or uninstall the plugin.

## Developing an index-aware search request processor

To provide a processor, a plugin implements `SearchPlugin#getIndexAwareSearchRequestProcessors()` and returns one or more `IndexAwareSearchRequestProcessor` instances. A processor receives a copy of the request body and an `IndexAwareContext` containing each target index's metadata and field mappings, and reports its result to a listener:

```java
public class MyPlugin extends Plugin implements SearchPlugin {
    @Override
    public List<IndexAwareSearchRequestProcessor> getIndexAwareSearchRequestProcessors() {
        return List.of(new MyProcessor());
    }
}

public class MyProcessor implements IndexAwareSearchRequestProcessor {
    @Override
    public boolean mayApplyTo(SearchSourceBuilder source) {
        // A cheap check on the request alone. If no processor returns true,
        // OpenSearch skips index resolution and mapping lookups for the request.
        return source.query() instanceof MatchQueryBuilder;
    }

    @Override
    public void process(SearchSourceBuilder source, IndexAwareContext context, ActionListener<SearchSourceBuilder> listener) {
        for (String index : context.getTargetIndices().keySet()) {
            Map<String, Object> field = context.getFieldMapping(index, "brand");
            // Decide per index based on the field mapping.
        }
        listener.onResponse(source);
    }
}
```

These types are marked `@ExperimentalApi`. Their Javadoc defines the full contract. The following requirements are the ones most likely to affect users of your plugin:

- **Don't block.** Complete the listener exactly once on every path, from a callback if the processor waits for a sub-search or another service. Mark a sub-search with `SubSearchMarker` so that it isn't processed again.
- **Replace, don't mutate.** Build replacement query builders and set them on the source instead of modifying the request's existing builders in place. Keep clauses you don't recognize, such as filters added by the Security plugin.
- **Scope rewrites safely.** If you limit clauses to specific indexes using `_index`, end the rewrite with a fallback alternative for any index not in `IndexAwareContext#getTargetIndices()`, usually the caller's original query, as shown in [Indexes that map a field differently](#indexes-that-map-a-field-differently). The `_index` field matches index names, so if an alias is moved during the search, a rewrite without a fallback can return no hits from the new index without reporting an error.
- **Decide which searches to act on.** Use `IndexAwareContext#getParentAction()` to identify the searches behind reindex and by-query operations and `IndexMetadata#isSystem()` to identify system indexes, and document what your processor does for them.
- **Provide a way to turn it off.** OpenSearch has no global switch for these processors, so provide a plugin setting or mapping parameter that turns your processor off.
- **Use `IndexAwareContext#getFieldMapping()` to resolve field names.** It resolves a field name the way a query does, including dotted paths, field aliases, multi-fields, and dotted field names under `disable_objects`, as described in [Dotted field names](#dotted-field-names). Walking the mapping yourself by splitting the name on dots misses fields under `disable_objects`.

For the full contract, see the Javadoc for [`IndexAwareSearchRequestProcessor`](https://github.com/opensearch-project/OpenSearch/blob/main/server/src/main/java/org/opensearch/search/indexaware/IndexAwareSearchRequestProcessor.java) and [`IndexAwareContext`](https://github.com/opensearch-project/OpenSearch/blob/main/server/src/main/java/org/opensearch/search/indexaware/IndexAwareContext.java).

## Related documentation

- [Modifying searches]({{site.url}}{{site.baseurl}}/search-plugins/modifying-searches/index/)
- [Search pipelines]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/)
- [Automatic processing based on the request]({{site.url}}{{site.baseurl}}/search-plugins/modifying-searches/automatic-processing/)
- [Search settings]({{site.url}}{{site.baseurl}}/install-and-configure/configuring-opensearch/search-settings/)
