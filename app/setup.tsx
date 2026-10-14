import { useState } from 'react';
import { router } from 'expo-router';
import { Text, useWindowDimensions, View } from 'react-native';
import { MAX_DOMAINS } from '../lib/import/models';
import { catalog } from '../lib/data/catalog';
import { useWorkspace } from '../lib/workspace-context';
import {
  Avatar,
  Body,
  Button,
  Card,
  Empty,
  Filters,
  Heading,
  Search,
  Small,
  styles,
} from '../components/ui';

export default function Setup() {
  const { state, mode, dispatch, companies } = useWorkspace();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const wide = useWindowDimensions().width > 800;
  const selected = state.personal.companyIds;
  const rejectionFull = (state.personal.imports?.rejectedDomains.length ?? 0) >= MAX_DOMAINS;
  const removalBlocked = (id: string) => rejectionFull && !!state.personal.imports?.confirmed[id];
  const filtered = catalog.companies.filter(
    (c) =>
      (category === 'All' || c.category === category) &&
      c.name.toLowerCase().includes(query.toLowerCase().trim()),
  );
  if (mode === 'demo')
    return (
      <View style={styles.stack}>
        <Empty level={1} title="Company setup is for your personal workspace">
          Demo companies are fictional and cannot be edited here.
        </Empty>
        <Button
          label="Switch to personal setup"
          onPress={() => dispatch({ type: 'MODE', mode: 'personal' })}
        />
      </View>
    );
  return (
    <View style={styles.stack}>
      <Text style={styles.eyebrow}>Your workspace / Manual selection</Text>
      <Heading level={1}>Which companies do you use?</Heading>
      <Body muted>
        One company is enough to start. Adding a company is your own report; it does not verify an
        account or any data the company holds.
      </Body>
      <Button label="Import mail export" onPress={() => router.push('/import')} />
      <Card>
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <Heading>{selected.length} selected</Heading>
          <Button
            label="View my map"
            icon="arrow"
            variant="primary"
            disabled={!selected.length}
            onPress={() => {
              dispatch({ type: 'MODE', mode: 'personal' });
              router.push('/map');
            }}
          />
        </View>
        {selected.length ? (
          <View style={styles.row}>
            {companies
              .filter((c) => selected.includes(c.id))
              .map((c) => (
                <Button
                  key={c.id}
                  label={`Remove ${c.name}`}
                  icon="close"
                  disabled={removalBlocked(c.id)}
                  onPress={() => dispatch({ type: 'REMOVE', mode, companyId: c.id })}
                />
              ))}
          </View>
        ) : (
          <Small>Your selection is empty. Choose a company below.</Small>
        )}
        <Small>
          Removing a company stops showing it and clears its task progress. It does not delete data
          held by that company. Imported domains also stay hidden on later imports while the removal
          decision is retained.
        </Small>
      </Card>
      {rejectionFull && (
        <Body>
          The import decision limit is full. Use Suggest again for a previously removed domain on
          the import screen to make room for another removal.
        </Body>
      )}
      <Search value={query} onChange={setQuery} />
      <Filters
        options={['All', ...new Set(catalog.companies.map((c) => c.category))]}
        value={category}
        onChange={setCategory}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {filtered.map((c) => (
          <View key={c.id} style={{ width: wide ? '49%' : '100%' }}>
            <Card style={{ padding: 20 }}>
              <View style={[styles.row, { flexWrap: 'nowrap' }]}>
                <Avatar name={c.name} />
                <View style={styles.grow}>
                  <Heading level={3}>{c.name}</Heading>
                  <Small>
                    {c.category} · {c.parent}
                  </Small>
                </View>
                <Button
                  label={selected.includes(c.id) ? `${c.name} selected` : `Add ${c.name}`}
                  selected={selected.includes(c.id)}
                  disabled={selected.includes(c.id) && removalBlocked(c.id)}
                  onPress={() =>
                    dispatch({
                      type: selected.includes(c.id) ? 'REMOVE' : 'ADD',
                      mode,
                      companyId: c.id,
                    })
                  }
                />
              </View>
              <Small>
                {catalog.facts.some((f) => f.companyId === c.id && f.value !== 'Unknown')
                  ? 'Selected policy facts reviewed · General information only'
                  : 'Policy information not yet reviewed'}
              </Small>
            </Card>
          </View>
        ))}
      </View>
      {!filtered.length && (
        <Empty title="No companies match">
          Try a shorter search or a different category. This version has a small bundled catalog.
        </Empty>
      )}
    </View>
  );
}
