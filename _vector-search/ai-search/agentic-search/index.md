---
layout: default
title: Agentic search
parent: AI search
nav_order: 75
has_children: true
has_toc: false
redirect_from:
  - /vector-search/ai-search/agentic-search/
---

# Agentic search
**Introduced 3.2**
{: .label .label-purple }

Agentic search lets you ask questions in natural language and have OpenSearch plan and execute the retrieval automatically. A preconfigured agent reads the question, plans the search, and returns relevant results.

You can configure agentic search using the API or OpenSearch Dashboards. This guide describes configuring agentic search using the API. To learn how to configure it in OpenSearch Dashboards, see [Configuring agentic search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/workflows/building-agentic-search-flows/).

## Agent types

Agentic search supports the following agent types.

Agent type | Tools | Conversation memory | Use when
:--- | :--- | :--- | :---
`conversational` | The `QueryPlanningTool` and other tools, such as tools for index discovery, index mapping retrieval, and external data access | Supported. To continue a conversation, provide a memory ID in the next query. | You need multi-step reasoning, automatic index selection, conversation context, or detailed reasoning traces for complex or ambiguous questions.
`flow` | The `QueryPlanningTool` only | Not supported | You need lower latency and cost, the questions are straightforward, and you specify the target index in the request.

Flow agents make fewer large language model (LLM) calls, so they respond faster and cost less to run. The following tutorial uses a conversational agent. To learn about flow agents, see [Using flow agents for agentic search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/agentic-search/flow-agent/).

## Prerequisite

Agentic search requires an agent configured with the [`QueryPlanningTool`]({{site.url}}{{site.baseurl}}/ml-commons-plugin/agents-tools/tools/query-planning-tool/). The following steps create this agent.

## Step 1: Create an index

Create an index for the documents that you want to search:

```json
PUT /iris-index
{
  "mappings": {
    "properties": {
      "petal_length_in_cm": {
        "type": "float"
      },
      "petal_width_in_cm": {
        "type": "float"
      },
      "sepal_length_in_cm": {
        "type": "float"
      },
      "sepal_width_in_cm": {
        "type": "float"
      },
      "species": {
        "type": "text",
        "fields": {
          "keyword": {
            "type": "keyword",
            "ignore_above": 256
          }
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

## Step 2: Ingest documents into the index

To ingest documents into the index created in the previous step, send the following request:

```json
POST _bulk
{ "index": { "_index": "iris-index", "_id": "1" } }
{ "petal_length_in_cm": 1.4, "petal_width_in_cm": 0.2, "sepal_length_in_cm": 5.1, "sepal_width_in_cm": 3.5, "species": "setosa" }
{ "index": { "_index": "iris-index", "_id": "2" } }
{ "petal_length_in_cm": 4.5, "petal_width_in_cm": 1.5, "sepal_length_in_cm": 6.4, "sepal_width_in_cm": 2.9, "species": "versicolor" }
```
{% include copy-curl.html %}

## Step 3: Create a model for the agent and QueryPlanningTool

Register a model for both the conversational agent and the `QueryPlanningTool`. This model analyzes natural language questions, coordinates tool usage, and generates OpenSearch query domain-specific language (DSL). For other model configurations, see [Model configuration]({{site.url}}{{site.baseurl}}/vector-search/ai-search/agentic-search/agent-customization/#model-configuration).

The following request registers an OpenAI GPT-5 model:

```json
POST /_plugins/_ml/models/_register
{
    "name": "My OpenAI model: gpt-5",
    "function_name": "remote",
    "description": "test model",
    "connector": {
        "name": "My openai connector: gpt-5",
        "description": "The connector to openai chat model",
        "version": 1,
        "protocol": "http",
        "parameters": {
            "model": "gpt-5"
        },
        "credential": {
            "openAI_key": "<OPENAI_API_KEY>"
        },
        "actions": [
            {
                "action_type": "predict",
                "method": "POST",
                "url": "https://api.openai.com/v1/chat/completions",
                "headers": {
                    "Authorization": "Bearer ${credential.openAI_key}"
                },
                "request_body": "{ \"model\": \"${parameters.model}\", \"messages\": [{\"role\":\"developer\",\"content\":\"${parameters.system_prompt}\"},${parameters._chat_history:-}{\"role\":\"user\",\"content\":\"${parameters.user_prompt}\"}${parameters._interactions:-}], \"reasoning_effort\":\"low\"${parameters.tool_configs:-}}"
            }
        ]
    }
}
```
{% include copy-curl.html %}

The response contains the model ID:

```json
{
  "task_id": "2g_FPKIB_goH4sf39bgS",
  "status": "CREATED",
  "model_id": "2w_FPKIB_goH4sf39rg5"
}
```

## Step 4: Create an agent

Create a `conversational` agent containing the `QueryPlanningTool`, which is required. You can add other tools as needed. The agent can use either a conversation index memory or an agentic memory.

### Create an agent with a conversation index memory

The following request creates a `conversational` agent that uses a `conversation_index` memory:

```json
POST /_plugins/_ml/agents/_register
{
  "name": "GPT 5 Agent for Agentic Search",
  "type": "conversational",
  "description": "Use this for Agentic Search",
  "llm": {
    "model_id": "<model ID from step 3>",
    "parameters": {
      "max_iteration": 15
    }
  },
  "memory": {
    "type": "conversation_index"
  },
  "parameters": {
    "_llm_interface": "openai/v1/chat/completions"
  },
  "tools": [
    {
      "type": "QueryPlanningTool"
    }
  ],
  "app_type": "os_chat"
}
```
{% include copy-curl.html %}

### Create an agent with an agentic memory

To save memories and interactions in a memory container, configure your agent to use [agentic memory]({{site.url}}{{site.baseurl}}/ml-commons-plugin/agentic-memory/). The following request creates a `conversational` agent that uses an `agentic_memory` memory. Provide the ID of an existing memory container:

```json
POST /_plugins/_ml/agents/_register
{
  "name": "GPT 5 Agent for Agentic Search",
  "type": "conversational",
  "description": "Use this for Agentic Search",
  "llm": {
    "model_id": "<model ID from step 3>",
    "parameters": {
      "max_iteration": 15
    }
  },
  "memory": {
    "type": "agentic_memory",
    "memory_container_id": "<memory container ID>"
  },
  "parameters": {
    "_llm_interface": "openai/v1/chat/completions"
  },
  "tools": [
    {
      "type": "QueryPlanningTool"
    }
  ],
  "app_type": "os_chat"
}
```
{% include copy-curl.html %}

For more information, see [Using agentic memory]({{site.url}}{{site.baseurl}}/vector-search/ai-search/agentic-search/agentic-memory/).

Both requests return the agent ID:

```json
{
  "agent_id": "4w_GPKIB_goH4sf3LLiV"
}
```

## Step 5: Create a search pipeline

Create a search pipeline containing an [`agentic_query_translator`]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/agentic-query-translator-processor/) search request processor and provide the agent ID from the previous step. The `embedding_model_id` parameter is optional. Provide it if you want the agent to generate semantic (`neural`) queries:

```json
PUT _search/pipeline/agentic-pipeline
{
  "request_processors": [
    {
      "agentic_query_translator": {
        "agent_id": "<Agent ID from Step 4>",
        "embedding_model_id": "<embedding model ID for semantic search>"
      }
    }
  ]
}
```
{% include copy-curl.html %}

For more information, see [Configuring agents for semantic search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/agentic-search/neural-search/).

## Step 6: Search the index

To perform agentic search, use an [`agentic` query]({{site.url}}{{site.baseurl}}/query-dsl/specialized/agentic/). The `query_text` parameter contains the natural language question (up to 1,000 characters). The optional `query_fields` parameter lists up to 25 fields that the agent should consider when generating the search query:

```json
GET iris-index/_search?search_pipeline=agentic-pipeline
{
  "query": {
    "agentic": {
      "query_text": "List all the flowers present",
      "query_fields": ["species", "petal_length_in_cm"]
    }
  }
}
```
{% include copy-curl.html %}

The search pipeline runs the agent, which uses the `QueryPlanningTool` to send the natural language question, the index mapping, and a default prompt to the LLM. The LLM generates a query in query DSL, and OpenSearch runs this query on the index. The `agentic` query must be the top-level query, and you cannot combine it with aggregations, sorting, highlighting, post filters, suggesters, rescoring, or field collapsing in the same request.

The response contains the matching documents:

```json
"hits": {
  "total": {
    "value": 2,
    "relation": "eq"
  },
  "max_score": 1.0,
  "hits": [
    {
      "_index": "iris-index",
      "_id": "1",
      "_score": 1.0,
      "_source": {
        "petal_length_in_cm": 1.4,
        "petal_width_in_cm": 0.2,
        "sepal_length_in_cm": 5.1,
        "sepal_width_in_cm": 3.5,
        "species": "setosa"
      }
    },
    {
      "_index": "iris-index",
      "_id": "2",
      "_score": 1.0,
      "_source": {
        "petal_length_in_cm": 4.5,
        "petal_width_in_cm": 1.5,
        "sepal_length_in_cm": 6.4,
        "sepal_width_in_cm": 2.9,
        "species": "versicolor"
      }
    }
  ]
}
```

## Advanced configurations

After you configure basic agentic search, you can add the following features:

- [Configure agentic search agents]({{site.url}}{{site.baseurl}}/vector-search/ai-search/agentic-search/agent-customization/): Configure your agent with different models, tools, and prompts.

- [Use flow agents]({{site.url}}{{site.baseurl}}/vector-search/ai-search/agentic-search/flow-agent/): Use flow agents for faster, lower-cost query planning when you don't need conversation memory or multiple tools.

- [Configure semantic search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/agentic-search/neural-search/): Configure agents to choose between keyword and semantic search based on the question.

- [Use search templates as examples]({{site.url}}{{site.baseurl}}/vector-search/ai-search/agentic-search/search-templates/): Provide search templates that the LLM uses as examples for query patterns that are difficult to generate consistently.

- [Fill search templates]({{site.url}}{{site.baseurl}}/vector-search/ai-search/agentic-search/agentic-search-templates/index/): Have the LLM fill the parameters of registered search templates in OpenSearch or the OpenSearch Agent Server.

- [Connect external MCP servers]({{site.url}}{{site.baseurl}}/vector-search/ai-search/agentic-search/mcp-server/): Provide the agent with access to external tools and data sources through Model Context Protocol (MCP) servers.

- [Build agentic search flows]({{site.url}}{{site.baseurl}}/vector-search/ai-search/workflows/building-agentic-search-flows/): Configure agents and run agentic search using AI search flows in OpenSearch Dashboards.

- [Rerank agentic search results]({{site.url}}{{site.baseurl}}/vector-search/ai-search/agentic-search/rerank-agentic-search-results/): Add a rerank search response processor to your agentic search pipeline.

- [Use agentic memory]({{site.url}}{{site.baseurl}}/vector-search/ai-search/agentic-search/agentic-memory/): Save memories and interactions in memory containers to keep context across conversations.

## Next steps

- [Inspecting agentic search and continuing conversations]({{site.url}}{{site.baseurl}}/vector-search/ai-search/agentic-search/agent-converse/): View the agent's reasoning steps and generated query DSL and continue conversations using a memory ID.