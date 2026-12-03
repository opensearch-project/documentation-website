---
layout: default
title: Conversational search with RAG
parent: AI search
has_children: false
nav_order: 70
redirect_from:
  - /ml-commons-plugin/conversational-search/
  - /search-plugins/conversational-search/
---

# Conversational search with RAG

Conversational search lets you ask questions in natural language and refine the answers by asking follow-up questions. The conversation becomes a dialog between you and a large language model (LLM). To answer follow-up questions, the model must remember the context of the entire conversation.

Conversational search is implemented using the following components:

- [Conversation history](#conversation-history) lets an LLM remember the context of the current conversation and understand follow-up questions.
- [Retrieval-augmented generation (RAG)](#rag) lets an LLM supplement its static knowledge base with proprietary or current information.

## Conversation history

Conversation history is stored using two resources: _memories_ and _messages_. A memory stores all messages for one conversation. A message represents a question/answer pair: a human-input question and an AI answer. Each message belongs to a memory. For more information, see [Memory APIs]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/memory-apis/index/).

When the Security plugin is enabled, each memory is private. Only the user who created a memory can access it.
{: .note}

## RAG

RAG retrieves data from the index and the conversation history and sends all the information as context to the LLM. The LLM then supplements its static knowledge base with the retrieved data. In OpenSearch, RAG is implemented through a search pipeline containing a [retrieval-augmented generation processor]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/rag-processor/). The processor intercepts OpenSearch query results, retrieves previous messages in the conversation from the conversation memory, and sends a prompt to the LLM. After the processor receives a response from the LLM, it saves the response in conversation memory and returns both the original OpenSearch query results and the LLM response.

The RAG processor provides built-in request and response formats for OpenAI, Amazon Bedrock, and Cohere models. To use another model, set the `llm_response_field` parameter. For more information, see [Step 6: Use the pipeline for RAG](#step-6-use-the-pipeline-for-rag).
{: .note}

Configuring the Cohere Command model for RAG requires a post-processing function that transforms the model output. For more information, see [Conversational search using Cohere Command]({{site.url}}{{site.baseurl}}/tutorials/gen-ai/rag/conversational-search-cohere/).

## Configuring conversational search

To configure conversational search, follow these steps:

1. [Create a connector for a model](#step-1-create-a-connector-for-a-model).
1. [Register and deploy the model](#step-2-register-and-deploy-the-model).
1. [Create a search pipeline](#step-3-create-a-search-pipeline).
1. [Ingest RAG data into an index](#step-4-ingest-rag-data-into-an-index).
1. [Create a conversation memory](#step-5-create-a-conversation-memory).
1. [Use the pipeline for RAG](#step-6-use-the-pipeline-for-rag).

### Step 1: Create a connector for a model

RAG requires an LLM. To connect to an LLM, create a [connector]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/connectors/). The following request creates a connector for the OpenAI gpt-4o-mini model:

```json
POST /_plugins/_ml/connectors/_create
{
  "name": "OpenAI Chat Connector",
  "description": "The connector to public OpenAI model service for gpt-4o-mini",
  "version": 2,
  "protocol": "http",
  "parameters": {
    "endpoint": "api.openai.com",
    "model": "gpt-4o-mini",
    "temperature": 0
  },
  "credential": {
    "openAI_key": "<YOUR_OPENAI_KEY>"
  },
  "actions": [
    {
      "action_type": "predict",
      "method": "POST",
      "url": "https://${parameters.endpoint}/v1/chat/completions",
      "headers": {
        "Authorization": "Bearer ${credential.openAI_key}"
      },
      "request_body": "{ \"model\": \"${parameters.model}\", \"messages\": ${parameters.messages}, \"temperature\": ${parameters.temperature} }"
    }
  ]
}
```
{% include copy-curl.html %}

The response contains the connector ID:

```json
{
  "connector_id": "u3DEbI0BfUsSoeNTti-1"
}
```

For example requests that connect to other services and models, see [OpenSearch-provided connector blueprints]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/supported-connectors/).
{: .tip}

### Step 2: Register and deploy the model

Register the LLM for which you created a connector in the previous step. In the request, provide the `connector_id` returned in the previous step:

```json
POST /_plugins/_ml/models/_register
{
  "name": "openAI-gpt-4o-mini",
  "function_name": "remote",
  "description": "test model",
  "connector_id": "u3DEbI0BfUsSoeNTti-1"
}
```
{% include copy-curl.html %}

OpenSearch returns a task ID for the register task and a model ID for the registered model:

```json
{
  "task_id": "gXDIbI0BfUsSoeNT_jAb",
  "status": "CREATED",
  "model_id": "gnDIbI0BfUsSoeNT_jAw"
}
```

To verify that the registration is complete, call the [Get ML Task API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/tasks-apis/get-task/):

```json
GET /_plugins/_ml/tasks/gXDIbI0BfUsSoeNT_jAb
```
{% include copy-curl.html %}

When registration is complete, the `state` in the response is `COMPLETED`:

```json
{
  "model_id": "gnDIbI0BfUsSoeNT_jAw",
  "task_type": "REGISTER_MODEL",
  "function_name": "REMOTE",
  "state": "COMPLETED",
  "worker_node": [
    "kYv-Z5-mQ4uCUy_cRC6LXA"
  ],
  "create_time": 1706927128091,
  "last_update_time": 1706927128125,
  "is_async": false
}
```

To deploy the model, provide the `model_id` to the Deploy API:

```json
POST /_plugins/_ml/models/gnDIbI0BfUsSoeNT_jAw/_deploy
```
{% include copy-curl.html %}

The response shows that the model is deployed:

```json
{
  "task_id": "cnDObI0BfUsSoeNTDzGd",
  "task_type": "DEPLOY_MODEL",
  "status": "COMPLETED"
}
```

### Step 3: Create a search pipeline

Create a search pipeline containing a `retrieval_augmented_generation` processor:

```json
PUT /_search/pipeline/rag-pipeline
{
  "response_processors": [
    {
      "retrieval_augmented_generation": {
        "tag": "openai_pipeline_demo",
        "description": "Demo pipeline Using OpenAI Connector",
        "model_id": "gnDIbI0BfUsSoeNT_jAw",
        "context_field_list": ["text"],
        "system_prompt": "You are a helpful assistant",
        "user_instructions": "Generate a concise and informative answer in less than 100 words for the given question"
      }
    }
  ]
}
```
{% include copy-curl.html %}

For information about the processor fields, see [Retrieval-augmented generation processor]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/rag-processor/).

### Step 4: Ingest RAG data into an index

RAG supplements the LLM knowledge with data stored in an index.

First, create an index for this data and set its default search pipeline to the pipeline created in the previous step:

```json
PUT /my-rag-test-data
{
  "settings": {
    "index.search.default_pipeline" : "rag-pipeline"
  },
  "mappings": {
    "properties": {
      "text": {
        "type": "text"
      }
    }
  }
}
```
{% include copy-curl.html %}

Next, ingest the supplementary data into the index:

```json
POST _bulk
{"index": {"_index": "my-rag-test-data", "_id": "1"}}
{"text": "Abraham Lincoln was born on February 12, 1809, in a log cabin on Sinking Spring Farm near Hodgenville, Kentucky. His family later moved to Knob Creek Farm and then to Indiana."}
{"index": {"_index": "my-rag-test-data", "_id": "2"}}
{"text": "Population of the New York City metro area by year:\n2023: 18,937,000, a 0.37% increase from 2022.\n2022: 18,867,000, a 0.23% increase from 2021.\n2021: 18,823,000, a 0.1% increase from 2020.\n2020: 18,804,000, a 0.01% decline from 2019."}
```
{% include copy-curl.html %}

### Step 5: Create a conversation memory

Create a conversation memory to store all messages from the conversation. To make the memory easy to identify, provide a name in the optional `name` field:

```json
POST /_plugins/_ml/memory/
{
  "name": "Conversation about NYC population"
}
```
{% include copy-curl.html %}

The response contains the memory ID:

```json
{
  "memory_id": "znCqcI0BfUsSoeNTntd7"
}
```

You provide this `memory_id` in RAG search requests to store the messages in the memory.

### Step 6: Use the pipeline for RAG

To use the RAG pipeline, send a query to OpenSearch and provide additional parameters in the `generative_qa_parameters` object in the `ext` object.

The `generative_qa_parameters` object supports the following parameters.

Parameter | Required | Description
:--- | :--- | :---
`llm_question` | Conditional | The question that the LLM must answer. Required if `llm_messages` is not provided.
`llm_model` | Conditional | The LLM to use (for example, `gpt-4o-mini`). Required if `llm_model` is not set in the processor configuration. If it is set in both places, the request value overrides the processor value. The value prefix determines the request and response format that the processor uses: `bedrock/` for Amazon Bedrock models, `bedrock-converse/` for the Amazon Bedrock Converse API, `cohere/` for Cohere models, and no prefix for OpenAI models.
`llm_response_field` | No | The name of the top-level field in the model response that contains the LLM answer. Use this parameter for models whose request and response format is not covered by the `llm_model` prefixes. When this parameter is set, the processor ignores the `llm_model` prefix and sends the prompt as a single string in the `inputs` connector parameter, so the connector request body must reference `${parameters.inputs}`.
`llm_messages` | Conditional | An array of messages to send to the LLM after the search results and conversation history. Each message is an object containing a `role` and a `content` array. Each `content` element contains one of the following objects: `text` (a string), `image` (an object containing a `format` and either `data` or `url`), or `document` (an object containing a `format`, `name`, and `data`). Supported only for OpenAI models and models using the Amazon Bedrock Converse API (`bedrock-converse/` prefix). Required if `llm_question` is not provided.
`system_prompt` | No | The system prompt sent to the LLM for this request. Overrides the `system_prompt` set in the processor.
`user_instructions` | No | The user instructions sent to the LLM for this request. Overrides the `user_instructions` set in the processor.
`memory_id` | No | The ID of the memory that stores the conversation. If you provide a `memory_id`, the pipeline retrieves the most recent messages in the specified memory (the number is set by `message_size`), adds them to the LLM prompt, and stores the new message in the memory. If you don't provide a `memory_id`, the prompt contains no conversation history.
`context_size` | No | The number of search results sent to the LLM. Use this parameter to stay within the model's token limit. Alternatively, you can use the `size` parameter in the search request to control the number of search results sent to the LLM.
`message_size` | No | The number of messages from the conversation history sent to the LLM. Like the number of search results, this affects the total number of tokens that the LLM receives. Default is `10`.
`timeout` | No | The number of seconds that the pipeline waits for the remote model to respond. Default is `30`.

If your LLM has a token limit, set the `size` field in your query to limit the number of documents in the search response. The RAG pipeline sends every document in the search results to the LLM.
{: .note}

An LLM cannot answer questions about events that occurred after its training data was collected. If you add current information as context, the LLM can generate a response. For example, you can ask the LLM about the population of the New York City metro area in 2023. The following request contains a `match` query and the LLM question. It provides the `memory_id` so that the message is stored in the memory:

```json
GET /my-rag-test-data/_search
{
  "query": {
    "match": {
      "text": "What's the population of NYC metro area in 2023"
    }
  },
  "ext": {
    "generative_qa_parameters": {
      "llm_model": "gpt-4o-mini",
      "llm_question": "What's the population of NYC metro area in 2023",
      "memory_id": "znCqcI0BfUsSoeNTntd7",
      "context_size": 5,
      "message_size": 5,
      "timeout": 15
    }
  }
}
```
{% include copy-curl.html %}

Because the context included a document containing the population of New York City, the LLM answers the question correctly. The response contains the matching documents and the LLM answer:

```json
{
  "took": 1,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 2,
      "relation": "eq"
    },
    "max_score": 1.8150723,
    "hits": [
      {
        "_index": "my-rag-test-data",
        "_id": "2",
        "_score": 1.8150723,
        "_source": {
          "text": "Population of the New York City metro area by year:\n2023: 18,937,000, a 0.37% increase from 2022.\n2022: 18,867,000, a 0.23% increase from 2021.\n2021: 18,823,000, a 0.1% increase from 2020.\n2020: 18,804,000, a 0.01% decline from 2019."
        }
      },
      {
        "_index": "my-rag-test-data",
        "_id": "1",
        "_score": 0.32870898,
        "_source": {
          "text": "Abraham Lincoln was born on February 12, 1809, in a log cabin on Sinking Spring Farm near Hodgenville, Kentucky. His family later moved to Knob Creek Farm and then to Indiana."
        }
      }
    ]
  },
  "ext": {
    "retrieval_augmented_generation": {
      "answer": "The population of the New York City metro area in 2023 was 18,937,000.",
      "message_id": "x3CecI0BfUsSoeNT9tV9"
    }
  }
}
```

Next, ask a follow-up question in the same conversation. Provide the same `memory_id` in the request:

```json
GET /my-rag-test-data/_search
{
  "query": {
    "match": {
      "text": "What was it in 2022"
    }
  },
  "ext": {
    "generative_qa_parameters": {
      "llm_model": "gpt-4o-mini",
      "llm_question": "What was it in 2022",
      "memory_id": "znCqcI0BfUsSoeNTntd7",
      "context_size": 5,
      "message_size": 5,
      "timeout": 15
    }
  }
}
```
{% include copy-curl.html %}

The LLM correctly identifies the subject of the conversation and returns a relevant response:

```json
{
  ...
  "ext": {
    "retrieval_augmented_generation": {
      "answer": "The population of the New York City metro area in 2022 was 18,867,000.",
      "message_id": "p3CvcI0BfUsSoeNTj9iH"
    }
  }
}
```

To verify that both messages were added to the memory, provide the `memory_id` to the [Get Message API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/memory-apis/get-message/):

```json
GET /_plugins/_ml/memory/znCqcI0BfUsSoeNTntd7/messages
```
{% include copy-curl.html %}

The response contains both messages:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "messages": [
    {
      "memory_id": "znCqcI0BfUsSoeNTntd7",
      "message_id": "x3CecI0BfUsSoeNT9tV9",
      "create_time": "2024-02-03T20:33:50.754708446Z",
      "updated_time": "2024-02-03T20:33:50.754708446Z",
      "input": "What's the population of NYC metro area in 2023",
      "prompt_template": "[{\"role\":\"system\",\"content\":\"You are a helpful assistant\"},{\"role\":\"user\",\"content\":\"Generate a concise and informative answer in less than 100 words for the given question\"}]",
      "response": "The population of the New York City metro area in 2023 was 18,937,000.",
      "origin": "retrieval_augmented_generation",
      "additional_info": {
        "metadata": "[\"Population of the New York City metro area by year:\\n2023: 18,937,000, a 0.37% increase from 2022.\\n2022: 18,867,000, a 0.23% increase from 2021.\\n2021: 18,823,000, a 0.1% increase from 2020.\\n2020: 18,804,000, a 0.01% decline from 2019.\",\"Abraham Lincoln was born on February 12, 1809, in a log cabin on Sinking Spring Farm near Hodgenville, Kentucky. His family later moved to Knob Creek Farm and then to Indiana.\"]"
      }
    },
    {
      "memory_id": "znCqcI0BfUsSoeNTntd7",
      "message_id": "p3CvcI0BfUsSoeNTj9iH",
      "create_time": "2024-02-03T20:36:10.24453505Z",
      "updated_time": "2024-02-03T20:36:10.24453505Z",
      "input": "What was it in 2022",
      "prompt_template": "[{\"role\":\"system\",\"content\":\"You are a helpful assistant\"},{\"role\":\"user\",\"content\":\"Generate a concise and informative answer in less than 100 words for the given question\"}]",
      "response": "The population of the New York City metro area in 2022 was 18,867,000.",
      "origin": "retrieval_augmented_generation",
      "additional_info": {
        "metadata": "[\"Abraham Lincoln was born on February 12, 1809, in a log cabin on Sinking Spring Farm near Hodgenville, Kentucky. His family later moved to Knob Creek Farm and then to Indiana.\",\"Population of the New York City metro area by year:\\n2023: 18,937,000, a 0.37% increase from 2022.\\n2022: 18,867,000, a 0.23% increase from 2021.\\n2021: 18,823,000, a 0.1% increase from 2020.\\n2020: 18,804,000, a 0.01% decline from 2019.\"]"
      }
    }
  ]
}
```
</details>

To create the connector, model, and search pipeline in one step, you can use the [conversational search workflow template]({{site.url}}{{site.baseurl}}/vector-search/ai-search/workflows/workflow-templates/#conversational-search-using-an-llm).
{: .tip}

## Next steps

- To learn how to build AI search applications, see [Tutorials]({{site.url}}{{site.baseurl}}/tutorials/).
- For tutorials that configure conversational search using specific models, see [Conversational search using OpenAI]({{site.url}}{{site.baseurl}}/tutorials/gen-ai/rag/conversational-search-openai/), [Conversational search using Anthropic Claude on Amazon Bedrock]({{site.url}}{{site.baseurl}}/tutorials/gen-ai/rag/conversational-search-claude-bedrock/), and [Conversational search using Ollama]({{site.url}}{{site.baseurl}}/tutorials/gen-ai/rag/conversational-search-ollama/).
- For tutorials that configure RAG using DeepSeek models, see [RAG using the DeepSeek Chat API]({{site.url}}{{site.baseurl}}/tutorials/gen-ai/rag/rag-deepseek-chat/), [RAG using DeepSeek-R1 on Amazon Bedrock]({{site.url}}{{site.baseurl}}/tutorials/gen-ai/rag/rag-deepseek-r1-bedrock/), and [RAG using DeepSeek-R1 in Amazon SageMaker]({{site.url}}{{site.baseurl}}/tutorials/gen-ai/rag/rag-deepseek-r1-sagemaker/).
