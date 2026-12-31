import { defineBackend } from '@aws-amplify/backend';
import { Stack } from 'aws-cdk-lib';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { auth } from './auth/resource';
import { data } from './data/resource';

const backend = defineBackend({ auth, data });
const api = backend.data.resources.graphqlApi;
const { account } = Stack.of(api);

const region = 'eu-north-1';
const profileId = 'eu.amazon.nova-2-lite-v1:0';
const profileArn =
  `arn:aws:bedrock:${region}:${account}:inference-profile/${profileId}`;

const bedrockDataSource = api.addHttpDataSource(
  'bedrockDS',
  `https://bedrock-runtime.${region}.amazonaws.com`,
  {
    authorizationConfig: {
      signingRegion: region,
      signingServiceName: 'bedrock',
    },
  },
);

const expires = { 'aws:CurrentTime': '2027-01-06T16:00:00Z' };

bedrockDataSource.grantPrincipal.addToPrincipalPolicy(
  new PolicyStatement({
    actions: ['bedrock:InvokeModel'],
    resources: [profileArn],
    conditions: { DateLessThan: expires },
  }),
);

const modelRegions = [
  'eu-central-1',
  'eu-north-1',
  'eu-south-1',
  'eu-south-2',
  'eu-west-1',
  'eu-west-3',
];

bedrockDataSource.grantPrincipal.addToPrincipalPolicy(
  new PolicyStatement({
    actions: ['bedrock:InvokeModel'],
    resources: modelRegions.map(
      (modelRegion) =>
        `arn:aws:bedrock:${modelRegion}::foundation-model/amazon.nova-2-lite-v1:0`,
    ),
    conditions: {
      DateLessThan: expires,
      StringEquals: { 'bedrock:InferenceProfileArn': profileArn },
    },
  }),
);