---
layout: default
title: Connector tool
has_children: false
has_toc: false
nav_order: 20
parent: Tools
grand_parent: Agents and tools
---

<!-- vale off -->
# Connector tool
**Introduced 2.15**
{: .label .label-purple }
<!-- vale on -->

The `ConnectorTool` sends requests to an external service using the service's REST API. For example, you can use a `ConnectorTool` to call an AWS Lambda function.

## Step 1: Create a connector containing an `execute` action

To use the `ConnectorTool`, you must create a [connector]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/connectors/) containing an `execute` action. In this example, you'll create a connector for a Lambda function that accepts two integers and returns their sum. Provide the function URL in the `url` field. For more information, see [Lambda function URLs](https://docs.aws.amazon.com/lambda/latest/dg/lambda-urls.html). The `request_body` defines a template for the request sent to the function and contains the `${parameters.number1}` and `${parameters.number2}` placeholders:

```json
POST _plugins/_ml/connectors/_create
{
  "name": "Lambda connector of simple calculator",
  "description": "Demo connector of lambda function",
  "version": 1,
  "protocol": "aws_sigv4",
  "parameters": {
    "region": "<YOUR AWS REGION>",
    "service_name": "lambda"
  },
  "credential": {
    "access_key": "<YOUR ACCESS KEY>",
    "secret_key": "<YOUR SECRET KEY>",
    "session_token": "<YOUR SESSION TOKEN>"
  },
  "actions": [
    {
      "action_type": "execute",
      "method": "POST",
      "url": "<YOUR LAMBDA FUNCTION URL>",
      "headers": {
        "content-type": "application/json"
      },
      "request_body": "{ \"number1\":\"${parameters.number1}\", \"number2\":\"${parameters.number2}\" }"
    }
  ]
}
```
{% include copy-curl.html %} 

OpenSearch returns a connector ID:

```json
{
  "connector_id": "Zz1XEJABXWrLmr4mewEF"
}
```

## Step 2: Register a flow agent that runs the `ConnectorTool`

In this example, the Lambda function adds the two input numbers and returns their sum in the `result` field:

```json
{
  "result": 5
}
```

By default, the `ConnectorTool` expects the Lambda function to return a field named `response`. To retrieve the result from the `result` field instead, specify the [JSON path](https://github.com/json-path/JsonPath) to the field (`$.result`) in the `response_filter` parameter. The `ConnectorTool` uses this path to extract the result.

To run the `ConnectorTool`, create a flow agent. A flow agent runs a sequence of tools in order and returns the last tool's output. To create a flow agent, send the following register agent request. Provide the connector ID returned in the previous step and a `response_filter`:

```json
POST /_plugins/_ml/agents/_register
{
  "name": "Demo agent of Lambda connector",
  "type": "flow",
  "description": "This is a demo agent",
  "app_type": "demo",
  "tools": [
    {
      "type": "ConnectorTool",
      "name": "lambda_function",
      "parameters": {
        "connector_id": "Zz1XEJABXWrLmr4mewEF",
        "response_filter": "$.result"
      }
    }
  ]
}
```
{% include copy-curl.html %} 

For parameter descriptions, see [Register parameters](#register-parameters).

OpenSearch returns an agent ID:

```json
{
  "agent_id": "az1XEJABXWrLmr4miAFj"
}
```

## Step 3: Run the agent

Run the agent by sending the following request. OpenSearch replaces the `${parameters.number1}` and `${parameters.number2}` placeholders with the `number1` and `number2` values in the request:

```json
POST /_plugins/_ml/agents/az1XEJABXWrLmr4miAFj/_execute
{
  "parameters": {
    "number1": 2,
    "number2": 3
  }
}
```
{% include copy-curl.html %} 

In the response, the `result` field contains the value returned by the Lambda function:

```json
{
  "inference_results": [
    {
      "output": [
        {
          "name": "response",
          "result": 5
        }
      ]
    }
  ]
}
```

## Register parameters

The following table lists all tool parameters that are available when registering an agent.

Parameter | Type | Required/Optional | Description
:--- | :--- | :--- | :---
`connector_id` | String | Required | The ID of a connector that contains an `execute` action.
`response_filter` | String | Optional | A [JSON path](https://github.com/json-path/JsonPath) to the response field that contains the result of invoking the API. If a `response_filter` is not specified, then the `ConnectorTool` expects the API response to be in a field named `response`.

## Execute parameters

The parameters that you pass when running the agent correspond to the placeholders in the `request_body` of the connector's `execute` action. For each `${parameters.<name>}` placeholder, provide a `<name>` parameter in the execute request. In this example, the parameters are `number1` and `number2`.

## Testing the tool

You can run this tool either as part of an agent workflow or independently using the [Execute Tool API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/execute-tool/). Use the Execute Tool API to test individual tools or perform standalone operations.