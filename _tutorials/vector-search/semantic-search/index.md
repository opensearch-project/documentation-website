---
layout: default
title: Semantic search
parent: Vector search
has_children: true
has_toc: false
nav_order: 50
redirect_from:
  - /vector-search/tutorials/semantic-search/
  - /tutorials/vector-search/semantic-search/
provider_api:
  - heading: "Semantic search using the OpenAI embedding model"
    link: "/tutorials/vector-search/semantic-search/semantic-search-openai/"
    list:
      - "<b>Platform:</b> OpenSearch, Amazon OpenSearch Service"
      - "<b>Model:</b> OpenAI embedding"  
      - "<b>Deployment:</b> Provider API"
  - heading: "Semantic search using Cohere Embed"
    link: "/tutorials/vector-search/semantic-search/semantic-search-cohere/"
    list:
      - "<b>Platform:</b> OpenSearch, Amazon OpenSearch Service"
      - "<b>Model:</b> Cohere Embed"  
      - "<b>Deployment:</b> Provider API"
bedrock:
  - heading: Semantic search using Amazon Bedrock Titan
    link: "/tutorials/vector-search/semantic-search/semantic-search-bedrock-titan/"
    list:
      - "<b>Platform:</b> OpenSearch, Amazon OpenSearch Service"
      - "<b>Model:</b> Amazon Titan"  
      - "<b>Deployment:</b> Amazon Bedrock"
  - heading: "Semantic search using Cohere Embed on Amazon Bedrock"
    link: "/tutorials/vector-search/semantic-search/semantic-search-bedrock-cohere/"
    list:
      - "<b>Platform:</b> OpenSearch, Amazon OpenSearch Service"
      - "<b>Model:</b> Cohere Embed"  
      - "<b>Deployment:</b> Amazon Bedrock"
  - heading: "Semantic search using Amazon Bedrock Titan in another account"
    link: /tutorials/vector-search/semantic-search/semantic-search-bedrock-titan-other/
    list:
      - "<b>Platform:</b> OpenSearch, Amazon OpenSearch Service"
      - "<b>Model:</b> Amazon Titan"  
      - "<b>Deployment:</b> Amazon Bedrock (in a different account than your Amazon OpenSearch Service account)"
sagemaker:
  - heading: Semantic search using a model in Amazon SageMaker
    link: /tutorials/vector-search/semantic-search/semantic-search-sagemaker/
    list: 
      - "<b>Platform:</b> OpenSearch, Amazon OpenSearch Service"
      - "<b>Model:</b> Custom"  
      - "<b>Deployment:</b> Amazon SageMaker"
cloudformation:
  - heading: Semantic search using AWS CloudFormation and Amazon Bedrock
    link: /tutorials/vector-search/semantic-search/semantic-search-cfn-bedrock/
    list:
      - "<b>Platform:</b> OpenSearch, Amazon OpenSearch Service"
      - "<b>Model:</b> Amazon Titan + Cohere"  
      - "<b>Deployment:</b> Amazon Bedrock + CloudFormation"
  - heading: Semantic search using AWS CloudFormation and Amazon SageMaker
    link: /tutorials/vector-search/semantic-search/semantic-search-cfn-sagemaker/
    list:
      - "<b>Platform:</b> OpenSearch, Amazon OpenSearch Service"
      - "<b>Model:</b> Custom"  
      - "<b>Deployment:</b> Amazon SageMaker + CloudFormation"
specialized:
  - heading: Semantic search using an asymmetric model
    link: /tutorials/vector-search/semantic-search/semantic-search-asymmetric/
    list: 
      - "<b>Platform:</b> OpenSearch"
      - "<b>Model:</b> Hugging Face Multilingual-E5-small "  
      - "<b>Deployment:</b> Local cluster"
  - heading: "Semantic search using text chunking"
    link: /tutorials/vector-search/semantic-search/long-document/
    list:
      - "<b>Platform:</b> OpenSearch, Amazon OpenSearch Service"
      - "<b>Model:</b> Amazon Titan Text Embeddings"  
      - "<b>Deployment:</b> Amazon Bedrock"
multimodal:
  - heading: "Multimodal search using ML inference processors"
    link: /tutorials/vector-search/semantic-search/multimodal-search-ml-inference/
    list:
      - "<b>Platform:</b> OpenSearch, Amazon OpenSearch Service"
      - "<b>Model:</b> Amazon Titan Multimodal Embeddings"
      - "<b>Deployment:</b> Amazon Bedrock"
  - heading: "Multimodal search using Amazon Nova Multimodal Embeddings"
    link: /tutorials/vector-search/semantic-search/multimodal-search-nova/
    list:
      - "<b>Platform:</b> OpenSearch, Amazon OpenSearch Service"
      - "<b>Model:</b> Amazon Nova Multimodal Embeddings"
      - "<b>Deployment:</b> Amazon Bedrock"

---
# Semantic search tutorials

Learn how to implement semantic search in OpenSearch using embedding models to match queries by meaning rather than exact keywords.

## Using a model provider API

The following tutorials show you how to generate embeddings by connecting directly to a model provider's API.

{% include cards.html cards=page.provider_api %}

## Using Amazon Bedrock

The following tutorials show you how to generate embeddings using models hosted on Amazon Bedrock.

{% include cards.html cards=page.bedrock %}

## Using Amazon SageMaker

The following tutorial shows you how to generate embeddings using a model deployed on Amazon SageMaker.

{% include cards.html cards=page.sagemaker %}

## Automating setup using AWS CloudFormation

The following tutorials show you how to use AWS CloudFormation templates to set up semantic search with models hosted on Amazon Bedrock or Amazon SageMaker.

{% include cards.html cards=page.cloudformation %}

## Using specialized models and techniques

The following tutorials show you how to use an asymmetric embedding model and how to search long documents using text chunking.

{% include cards.html cards=page.specialized %}

## Multimodal search

The following tutorials show you how to search text and images using multimodal embedding models.

{% include cards.html cards=page.multimodal %}
