import { util } from '@aws-appsync/utils';

export function request(ctx) {
  const ingredients = (ctx.args.ingredients || []).join(', ').trim();

  if (!ingredients) {
    util.error('Enter at least one ingredient.', 'BadRequest');
  }

  return {
    method: 'POST',
    resourcePath: '/model/eu.amazon.nova-2-lite-v1:0/converse',
    params: {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          {
            role: 'user',
            content: [{ text: `Suggest a short recipe using: ${ingredients}.` }],
          },
        ],
        inferenceConfig: { maxTokens: 350 },
      }),
    },
  };
}

export function response(ctx) {
  if (ctx.error || ctx.result.statusCode !== 200) {
    util.error('Could not generate a recipe.', 'BedrockError');
  }

  const { output } = JSON.parse(ctx.result.body);
  const body = output.message.content.map((block) => block.text || '').join('');
  return { body };
}