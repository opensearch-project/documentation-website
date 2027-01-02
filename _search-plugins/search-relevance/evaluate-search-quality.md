---
layout: default
title: Evaluating search quality
nav_order: 50
parent: Search Relevance Workbench
grand_parent: Optimizing search quality
has_children: false
has_math: true
---

# Evaluating search quality

Search Relevance Workbench can run pointwise experiments to evaluate search configuration quality using provided queries and relevance judgments.

For more information about creating a query set, see [Query sets]({{site.url}}{{site.baseurl}}/search-plugins/search-relevance/query-sets/).

For more information about creating search configurations, see [Search Configurations]({{site.url}}{{site.baseurl}}/search-plugins/search-relevance/search-configurations/).

For more information about creating judgments, see [Judgments]({{site.url}}{{site.baseurl}}/search-plugins/search-relevance/judgments/).

## Creating a pointwise experiment

A pointwise experiment compares your search configuration results against provided relevance judgments to evaluate search quality.

### Example request

```json
PUT _plugins/_search_relevance/experiments
{
   	"querySetId": "a02cedc2-249d-41de-be3e-662f6f221689",
   	"searchConfigurationList": ["4f90e474-0806-4dd2-a8dd-0fb8a5f836eb"],
    "judgmentList": ["d3d93bb3-2cf4-4da0-8d31-c298427c2756"],
   	"size": 8,
   	"type": "POINTWISE_EVALUATION"
}
```

### Request body fields

The following table lists the available input parameters.

Field | Data type |  Description
:---  | :--- | :---
`querySetId` | String |	The ID of the query set.
`searchConfigurationList` | List | A list of search configuration IDs to use for comparison.
`judgmentList` | Array[String] | A list of judgment IDs to use for evaluating search accuracy.
`size` | Integer | The number of documents to return in the results.
`type` | String | The type of experiment to run. Valid values are `PAIRWISE_COMPARISON`, `HYBRID_OPTIMIZER`, or `POINTWISE_EVALUATION`. Depending on the experiment type, you must provide different body fields in the request. `PAIRWISE_COMPARISON` is for comparing two search configurations against a query set and is used [here]({{site.url}}{{site.baseurl}}/search-plugins/search-relevance/compare-query-sets/). `HYBRID_OPTIMIZER` is for combining results and is used [here]({{site.url}}{{site.baseurl}}/search-plugins/search-relevance/optimize-hybrid-search/). `POINTWISE_EVALUATION` is for evaluating a search configuration against judgments and is used [here]({{site.url}}{{site.baseurl}}/search-plugins/search-relevance/evaluate-search-quality/).

### Example response

```json
{
  "experiment_id": "d707fa0f-3901-4c8b-8645-9a17e690722b",
  "experiment_result": "CREATED"
}
```

## Managing the results

To retrieve experiment results, follow the same process used for [comparing query sets]({{site.url}}{{site.baseurl}}/search-plugins/search-relevance/compare-query-sets/) in pairwise experiments.

The following is an example completed response:

<details open markdown="block">
  <summary>
    Response
  </summary>

```json
{
    "took": 140,
    "timed_out": false,
    "_shards": {
        "total": 1,
        "successful": 1,
        "skipped": 0,
        "failed": 0
    },
    "hits": {
        "total": {
            "value": 1,
            "relation": "eq"
        },
        "max_score": 1.0,
        "hits": [
            {
                "_index": ".plugins-search-relevance-experiment",
                "_id": "bb609dc9-e357-42ec-a956-92b43be0a3ab",
                "_score": 1.0,
                "_source": {
                    "id": "bb609dc9-e357-42ec-a956-92b43be0a3ab",
                    "timestamp": "2025-06-13T08:06:46.046Z",
                    "type": "POINTWISE_EVALUATION",
                    "status": "COMPLETED",
                    "querySetId": "a02cedc2-249d-41de-be3e-662f6f221689",
                    "searchConfigurationList": [
                        "4f90e474-0806-4dd2-a8dd-0fb8a5f836eb"
                    ],
                    "judgmentList": [
                        "d3d93bb3-2cf4-4da0-8d31-c298427c2756"
                    ],
                    "size": 8,
                    "results": [
                        {
                            "evaluationId": "10c60fee-11ca-49b0-9e8a-82cb7b2c044b",
                            "searchConfigurationId": "4f90e474-0806-4dd2-a8dd-0fb8a5f836eb",
                            "queryText": "tv"
                        },
                        {
                            "evaluationId": "c03a5feb-8dc2-4f7f-9d31-d99bfb392116",
                            "searchConfigurationId": "4f90e474-0806-4dd2-a8dd-0fb8a5f836eb",
                            "queryText": "led tv"
                        }
                    ]
                }
            }
        ]
    }
}
```

</details>

The results include an evaluation result ID for each search configuration. To view detailed results, query the `search-relevance-evaluation-result` index using this ID.

The following is an example of the detailed results:

<details open markdown="block">
  <summary>
    Response
  </summary>

```json
{
    "took": 59,
    "timed_out": false,
    "_shards": {
        "total": 1,
        "successful": 1,
        "skipped": 0,
        "failed": 0
    },
    "hits": {
        "total": {
            "value": 1,
            "relation": "eq"
        },
        "max_score": 1.0,
        "hits": [
            {
                "_index": "search-relevance-evaluation-result",
                "_id": "10c60fee-11ca-49b0-9e8a-82cb7b2c044b",
                "_score": 1.0,
                "_source": {
                    "id": "10c60fee-11ca-49b0-9e8a-82cb7b2c044b",
                    "timestamp": "2025-06-13T08:06:40.869Z",
                    "searchConfigurationId": "4f90e474-0806-4dd2-a8dd-0fb8a5f836eb",
                    "searchText": "tv",
                    "judgmentIds": [
                        "d3d93bb3-2cf4-4da0-8d31-c298427c2756"
                    ],
                    "documentIds": [
                        "B07Q7VGW4Q",
                        "B00GXD4NWE",
                        "B07VML1CY1",
                        "B07THVCJK3",
                        "B07RKSV7SW",
                        "B010EAW8UK",
                        "B07FPP6TB5",
                        "B073G9ZD33"
                    ],
                    "metrics": [
                        {
                            "metric": "Coverage@8",
                            "value": 0.0
                        },
                        {
                            "metric": "Precision@8",
                            "value": 0.0
                        },
                        {
                            "metric": "Recall@8",
                            "value": 0.0
                        },
                        {
                            "metric": "MAP@8",
                            "value": 0.0
                        },
                        {
                            "metric": "MRR",
                            "value": 0.0
                        },
                        {
                            "metric": "DCG@8",
                            "value": 0.0
                        },
                        {
                            "metric": "NDCG@8",
                            "value": 0.0
                        }
                    ]
                }
            }
        ]
    }
}
```

</details>

The results include the original request parameters along with the following metric values, calculated separately for each query. Each value is rounded to two decimal places when it is stored, so summaries across queries are built from the rounded values.

### Graded and binary metrics

`NDCG@k` and `DCG@k` use the judgment ratings directly, so a document rated 3 counts for more than a document rated 1. `Precision@k`, `Recall@k`, `MAP@k`, and `MRR` only need to know whether a document is relevant. For these metrics, a document is relevant when its rating is greater than 0 and at least a relevance threshold that is calculated separately for each query from that query's judgments:

$$
\text{threshold} = \max(0.5 \times \text{highest rating},\ \text{90th percentile of ratings})
$$

The 90th percentile uses the nearest-rank method over all of the query's ratings, including ratings of 0. Because the threshold depends on the judgment distribution, adding or removing judgments for a query, including judgments with a rating of 0, can change which documents count as relevant and can change `Precision@k`, `Recall@k`, `MAP@k`, and `MRR`. `NDCG@k` and `DCG@k` are not affected by the threshold. The threshold was introduced in OpenSearch 3.6; earlier versions treat any rating greater than 0 as relevant.

### Metrics

The following table describes each metric and when to use it.

| Metric | What it measures | When to use it |
| :--- | :--- | :--- |
| `Coverage@k` | The proportion of returned documents (up to k) that have a judgment. | Check this first. When coverage is low, the other metrics treat unjudged documents as not relevant and can understate quality. |
| `Precision@k` | The proportion of relevant documents in the top k results. If fewer than k documents are returned, the denominator is the number of returned documents. | When users mostly look at the first page of results and you want to know how much of it is relevant. |
| `Recall@k` | The proportion of all relevant documents in the judgment list that appear in the top k results. | When finding every relevant document matters, for example, in legal or research search. Judged documents that are not in the index still count toward the total. |
| `MAP@k` | Mean Average Precision: the sum of the precision values at each rank in the top k where a relevant document appears, divided by the total number of relevant documents in the judgment list. | When both finding relevant documents and ranking them early matter. |
| `MRR` | Mean Reciprocal Rank: 1 divided by the rank of the first relevant document in the top k results, or 0 if there is none. | When users need one good answer, for example, known-item or navigational search. |
| `DCG@k` | Discounted Cumulative Gain: the sum of (2<sup>rating</sup> − 1) / log<sub>2</sub>(rank + 1) over the top k results. Unjudged documents contribute 0. | When you want a graded score that is not normalized. Values depend on the rating scale and are not comparable across queries. |
| `NDCG@k` | Normalized DCG: `DCG@k` divided by the `DCG@k` of the ideal ordering of all judged documents for the query. Ranges from 0 to 1. | The general-purpose ranking metric when you have graded judgments. Use it to compare configurations on the same query set. |

For more information about these measures, see [Evaluation measures (information retrieval)](https://en.wikipedia.org/wiki/Evaluation_measures_(information_retrieval)).

To review these results visually, see [Exploring search evaluation results]({{site.url}}{{site.baseurl}}/search-plugins/search-relevance/explore-experiment-results/).

To schedule automatic evaluations, see [Monitoring search quality]({{site.url}}{{site.baseurl}}/search-plugins/search-relevance/regularly-scheduled-experiments/).
