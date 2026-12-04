---
layout: default
title: Managing ML models in OpenSearch Dashboards
parent: Integrating ML models
nav_order: 120
redirect_from:
  - /ml-commons-plugin/ml-dashbaord/
---

# Managing ML models in OpenSearch Dashboards
**Introduced 2.9**
{: .label .label-purple }

Administrators of machine learning (ML) clusters can use OpenSearch Dashboards to check the status of the ML models deployed in a cluster. The status shows the nodes on which each model responds, which helps you find unresponsive nodes and provision nodes so that your models run efficiently.

You can register and deploy models using the API only. For more information, see [Using ML models within OpenSearch]({{site.url}}{{site.baseurl}}/ml-commons-plugin/using-ml-models/).

## Viewing deployed models

To view the models deployed in your cluster, on the top menu, select **OpenSearch Plugins** > **Machine Learning**. The **Models** table on the **Overview** page lists every model that is deployed, partially deployed, or failed to deploy.

If the **Use New Home Page** advanced setting is enabled, select the **Settings** icon at the bottom of the left navigation, and then select **Data administration**. In the **Machine learning** section, select the **AI models** card. The **AI models** page lists the same models.

The table contains the following columns.

| Column | Description |
| :--- | :--- |
| **Name** | The model name. |
| **Source** | **Local** for a model deployed in the cluster or **External** for an [externally hosted model]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/). |
| **Connector name** | The name of the connector that an externally hosted model uses. |
| **Status** | **Responding** if the model responds on all nodes to which it is deployed, **Partially responding** if it responds on some of these nodes, or **Not responding** if it doesn't respond on any node. |
| **Model ID** | The model ID. |
| **Action** | The actions that you can take for the model. |

To find a model, enter its name or ID in the search box. To narrow the list, use the **Source**, **Connector name**, and **Status** filters. To update the table automatically, set a refresh interval.

## Viewing model status by node

To view the details of a model, in the **Action** column, select the **View status details** icon. The details panel shows the model's status, source, and model ID.

For a local model, the panel also contains the **Status by node** section, which shows the number of nodes on which the model responds and lists each node's ID and status. Use the node ID to investigate why a node is not responding.

For an externally hosted model, the panel contains the **Connector details** section, which shows the connector's name, ID, and description.

## Next steps

For more information about how to manage ML models in OpenSearch, see [Using ML models within OpenSearch]({{site.url}}{{site.baseurl}}/ml-commons-plugin/using-ml-models/).
