import { useState, type FormEvent } from 'react';
import { Authenticator, Button, Flex, TextField } from '@aws-amplify/ui-react';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import '@aws-amplify/ui-react/styles.css';

import type { Schema } from '../amplify/data/resource';
import outputs from '../amplify_outputs.json';

Amplify.configure(outputs);
const client = generateClient<Schema>({ authMode: 'userPool' });

function RecipeForm({ onSignOut }: { onSignOut: () => void }) {
  const [recipe, setRecipe] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function generateRecipe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const form = new FormData(event.currentTarget);
    const ingredients = String(form.get('ingredients') ?? '')
      .split(',')
      .map((ingredient) => ingredient.trim())
      .filter(Boolean);

    setRecipe('');
    setError('');

    if (!ingredients.length) {
      setError('Enter at least one ingredient.');
      return;
    }

    setLoading(true);
    try {
      const { data, errors } = await client.queries.askBedrock({ ingredients });
      const text = data?.body?.trim();

      if (errors?.length || !text) {
        setError(errors?.[0]?.message ?? 'No recipe was returned.');
        return;
      }

      setRecipe(text);
    } catch {
      setError('Could not reach the recipe service. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: '42rem', margin: '2rem auto', padding: '0 1rem' }}>
      <Flex justifyContent="space-between" alignItems="center" wrap="wrap">
        <h1>Recipe Generator</h1>
        <Button type="button" onClick={onSignOut}>Sign out</Button>
      </Flex>

      <form onSubmit={generateRecipe}>
        <Flex direction="column" gap="1rem">
          <TextField
            name="ingredients"
            label="Ingredients, separated by commas"
            placeholder="Rice, chicken, onion"
            isRequired
          />
          <Button type="submit" variation="primary" isLoading={loading}
            loadingText="Generating recipe…">
            Generate recipe
          </Button>
        </Flex>
      </form>

      {error && <p role="alert">{error}</p>}
      {recipe && (
        <section aria-live="polite">
          <h2>Your recipe</h2>
          <p style={{ whiteSpace: 'pre-wrap' }}>{recipe}</p>
        </section>
      )}
    </main>
  );
}

export default function App() {
  return (
    <Authenticator>
      {({ signOut }) => <RecipeForm onSignOut={() => signOut?.()} />}
    </Authenticator>
  );
}