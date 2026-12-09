---
layout: default
title: Using ML models within OpenSearch
parent: Integrating ML models
has_children: true
has_toc: false
nav_order: 50
redirect_from:
   - /ml-commons-plugin/model-serving-framework/
   - /ml-commons-plugin/ml-framework/
models:
  - heading: "Pretrained models provided by OpenSearch"
    link: "/ml-commons-plugin/pretrained-models/"
    description: "Explore OpenSearch's collection of optimized ML models for immediate use in AI applications"
  - heading: "Custom models"
    link: "/ml-commons-plugin/custom-local-models/"
    description: "Learn how to upload and serve your own ML models in OpenSearch for specialized use cases"
gpu:
  - heading: "GPU acceleration"
    link: "/ml-commons-plugin/gpu-acceleration/"
    description: "Take advantage of GPU acceleration on your ML node for better performance"
---

# Using ML models within OpenSearch
**Introduced 2.9**
{: .label .label-purple }

You can upload machine learning (ML) models to your OpenSearch cluster and run them locally. Choose one of the following options.

{% include cards.html cards=page.models variant="spaced" %}

For production environments, run local models on dedicated ML nodes. For more information, see [Node selection settings]({{site.url}}{{site.baseurl}}/ml-commons-plugin/cluster-settings/#node-selection-settings).
{: .important}

Running local models on the CentOS 7 operating system is not supported. Additionally, some local models can't run on all hardware and operating systems.
{: .important}

{% include cards.html cards=page.gpu variant="spaced" %}
