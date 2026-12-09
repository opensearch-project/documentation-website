---
layout: default
title: Integrating ML models
nav_order: 10
has_children: true
more_cards:
  - heading: "Get started with AI search"
    description: "Learn how to implement semantic and hybrid search in OpenSearch"
    link: "/tutorials/vector-search/neural-search-tutorial/"
local_model:
  - heading: "Pretrained models provided by OpenSearch"
    link: "/ml-commons-plugin/pretrained-models/"
    description: "Requires minimal setup and avoids the time and effort required to train a custom model"
  - heading: "Custom models"
    link: "/ml-commons-plugin/custom-local-models/"
    description: "Offers customization for your specific use case"
external_model:
  - heading: "Externally hosted models"
    link: "/ml-commons-plugin/remote-models/"
    description: "Learn how to create connectors for models hosted on third-party platforms"
---

# Integrating ML models

OpenSearch supports machine learning (ML) models that you can use with vector search to retrieve semantically similar documents. This semantic search capability improves search relevance for your applications.

Before you get started, you'll need to [set up]({{site.url}}{{site.baseurl}}/getting-started/quickstart/) and [secure]({{site.url}}{{site.baseurl}}/security/index/) your cluster. 
{: .tip}

## Choosing a model

To integrate an ML model into your search workflow, choose one of the following options.

### Local model

Upload a model to the OpenSearch cluster and use it locally. This option allows you to serve the model in your OpenSearch cluster but may require significant system resources.

{% include cards.html cards=page.local_model variant="spaced" %}

### Externally hosted model

Connect to a model hosted on a third-party platform. This option requires more setup but lets you use models that are already hosted on a service other than OpenSearch.

{% include cards.html cards=page.external_model variant="spaced" %}

You can use local and externally hosted models in the same cluster.
{: .note}

## Tutorial

{% include cards.html cards=page.more_cards variant="spaced" %}

## Using a model

You can use an ML model in one of the following ways:

- [Invoke a model for inference](#invoking-a-model-for-inference).
- [Use a model for search](#using-a-model-for-search).

### Invoking a model for inference

To invoke a model, call the [Predict API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/train-predict/predict/). For example, you can test a text embedding model to see the vector embeddings that it generates.

For model-based algorithms, such as k-means, you can [train a model]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/train-predict/train/) in OpenSearch and then use the trained model for inference. To train a model and run inference on the same data in a single request, use the [Train and Predict API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/train-predict/train-and-predict/).

### Using a model for search

OpenSearch supports multiple search methods that integrate with ML models. For more information, see [AI search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/).

## Disabling a model

You can temporarily disable a model when you don't want to undeploy or delete it. Disable a model by calling the [Update Model API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/model-apis/update-model/) and setting `is_enabled` to `false`. You can disable only text embedding models and externally hosted models. When you disable a model, it becomes unavailable for [Predict API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/train-predict/predict/) requests. If you disable a model that is undeployed, the model remains disabled after deployment. To use the model for inference, enable it by setting `is_enabled` to `true`.

## Rate limiting inference calls

Setting a rate limit for Predict API calls on your ML models allows you to reduce your model inference costs. You can set a rate limit for the number of Predict API calls at the following levels:

- For all users of the model: Call the Update Model API and specify a `rate_limiter`. You can set a model-level rate limit only for text embedding models and externally hosted models. For more information, see [Update Model API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/model-apis/update-model/).
- For specific users of the model: Create a controller. Because multiple users can share a model, you can configure the controller to set different rate limits for different users. For more information, see [Create Controller API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/controller-apis/create-controller/).

If you specify both a model-level rate limit and a user-level rate limit, the more restrictive of the two applies. For example, if the model-level limit is 2 requests per minute and the user-level limit is 4 requests per minute, the overall limit is 2 requests per minute.

To set the rate limit, provide the maximum number of requests (`limit`) and the time unit (`unit`). OpenSearch divides the limit evenly among the nodes on which the model is deployed. Each node can accept a burst of requests up to its share of the limit and then accepts new requests at a steady rate. For example, if you set a limit of 4 requests per minute for a model deployed on one node, the node can accept 4 requests at once and then accepts 1 request every 15 seconds. OpenSearch rejects requests that exceed the limit with a 429 status code.
