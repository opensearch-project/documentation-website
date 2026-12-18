---
layout: default
title: List Alias tool
has_children: false
has_toc: false
nav_order: 34
parent: Tools
grand_parent: Agents and tools
---

<!-- vale off -->
# List Alias tool
**Introduced 3.11**
{: .label .label-purple }
<!-- vale on -->

The `ListAliasTool` returns a deduplicated, alphabetically sorted list of index aliases in the OpenSearch cluster that the current user can access, similarly to the [Get Alias API]({{site.url}}{{site.baseurl}}/api-reference/alias/get-alias/). Use this tool to discover alias names without listing every underlying index.

## Step 1: Register a flow agent that will run the ListAliasTool

A flow agent runs a sequence of tools in order and returns the last tool's output. To create a flow agent, send the following register agent request:

```json
POST /_plugins/_ml/agents/_register
{
  "name": "Test_Agent_For_ListAlias_tool",
  "type": "flow",
  "description": "this is a test agent for the ListAliasTool",
  "tools": [
    {
      "type": "ListAliasTool",
      "name": "DemoListAliasTool"
    }
  ]
}
```
{% include copy-curl.html %}

OpenSearch responds with an agent ID:

```json
{
  "agent_id": "9X7xWI0Bpc3sThaJdY9i"
}
```

## Step 2: Run the agent

Before you run the agent, create some indexes that have aliases:

```json
PUT /logs-000001
{
  "aliases": {
    "logs-all": {},
    "logs-app": {}
  }
}
```
{% include copy-curl.html %}

```json
PUT /metrics-000001
{
  "aliases": {
    "metrics-all": {}
  }
}
```
{% include copy-curl.html %}

Then, run the agent by sending the following request. To list all aliases, omit the `aliases` parameter or pass an empty array:

```json
POST /_plugins/_ml/agents/9X7xWI0Bpc3sThaJdY9i/_execute
{
  "parameters": {}
}
```
{% include copy-curl.html %}

OpenSearch returns the alias names as a JSON array:

```json
{
  "inference_results": [
    {
      "output": [
        {
          "name": "response",
          "result": """["logs-all","logs-app","metrics-all"]"""
        }
      ]
    }
  ]
}
```

To list only aliases that match specific names or wildcard patterns, pass them as a JSON array in a string:

```json
POST /_plugins/_ml/agents/9X7xWI0Bpc3sThaJdY9i/_execute
{
  "parameters": {
    "aliases": "[\"logs-*\"]"
  }
}
```
{% include copy-curl.html %}

OpenSearch returns only the matching aliases:

```json
{
  "inference_results": [
    {
      "output": [
        {
          "name": "response",
          "result": """["logs-all","logs-app"]"""
        }
      ]
    }
  ]
}
```

## Register parameters

The following table lists all tool parameters that are available when registering an agent.

<!-- vale off -->
Parameter | Type | Required/Optional | Description
:--- | :--- | :--- | :---
`description` | String | Optional | A custom description of the tool. Default is a description of the tool's purpose and its `aliases` argument.
`attributes` | Object | Optional | Tool attributes, including `input_schema` (the JSON schema of the tool input) and `strict` (default is `false`).
<!-- vale on -->

## Execute parameters

The following table lists all tool parameters that are available when running the agent.

<!-- vale off -->
Parameter | Type | Required/Optional | Description
:--- | :--- | :--- | :---
`aliases` | String | Optional | A JSON array of alias names or wildcard patterns, specified as a string (for example, `"[\"alias1\", \"logs-*\"]"`). Default is an empty array, which returns all aliases that the user can access. The value must be a valid JSON array of non-empty strings; otherwise, the request fails.
<!-- vale on -->

## Testing the tool

You can run this tool either as part of an agent workflow or independently using the [Execute Tool API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/execute-tool/). The Execute Tool API is useful for testing individual tools or performing standalone operations.
