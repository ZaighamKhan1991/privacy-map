import { useState } from 'react';
import { Text, View } from 'react-native';
import { trackerSnapshot } from '../lib/data/trackers';
import { publicWebsiteRequests } from '../lib/domain/trackers';
import { TRACKER_SOURCE_URL, TRACKER_LICENSE_URL } from '../lib/domain/tracker-schema';
import { Body, Button, Card, Heading, Small, styles } from './ui';
import { openReviewedUrl } from './EvidencePanel';

export default function WebsiteTrackers({ domain }: { domain: string }) {
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState('');
  const edges = publicWebsiteRequests(domain);
  return (
    <Card testID="website-trackers">
      <Heading>Public website requests</Heading>
      <Small>Requests sampled on public websites. Separate from your account data.</Small>
      <Button
        label={
          expanded
            ? 'Hide website request graph'
            : edges.length
              ? `Explore ${edges.length} sampled website ${edges.length === 1 ? 'request' : 'requests'}`
              : 'No match in this US sample'
        }
        selected={expanded}
        onPress={() => setExpanded(!expanded)}
      />
      {expanded && (
        <>
          <Small>
            A separate public crawl snapshot, not your browsing or account data. “Loads requests to”
            describes sampled website requests; it does not establish personal disclosure, sale, or
            what an account holder’s data is used for.
          </Small>
          <Small>
            DuckDuckGo Tracker Radar · US · eight-tracker sample · retrieved{' '}
            {trackerSnapshot.retrievedAt} · upstream {trackerSnapshot.upstreamDate} · CC BY-NC-SA
            4.0. Samples can be old and incomplete. One leading www. is treated as the same site;
            other subdomains are not matched to the base domain.
          </Small>
          {!edges.length ? (
            <Body>
              No exact site match in this limited sample. This does not mean the website has no
              trackers.
            </Body>
          ) : (
            <>
              {expanded && (
                <View style={styles.stack} testID="website-request-graph">
                  {edges.map((edge) => (
                    <View
                      key={edge.tracker}
                      style={{
                        borderWidth: 1,
                        borderColor: '#7A8A80',
                        borderRadius: 12,
                        padding: 16,
                        gap: 8,
                      }}
                    >
                      <Text style={[styles.body, { fontWeight: '600' }]}>{edge.site}</Text>
                      <Small>↓ loads requests to · reported in this snapshot</Small>
                      <Text style={[styles.body, { fontWeight: '600' }]}>{edge.tracker}</Text>
                      <Small>⇓ owner listed by the dataset</Small>
                      <Body>{edge.owner}</Body>
                    </View>
                  ))}
                </View>
              )}
            </>
          )}
          <View style={styles.row}>
            <Button
              label="Tracker snapshot source ↗"
              variant="quiet"
              onPress={() =>
                void openReviewedUrl(
                  `${TRACKER_SOURCE_URL}/tree/${trackerSnapshot.revision}/domains/US`,
                ).catch(() => setError('The dataset source could not be opened.'))
              }
            />
            <Button
              label="Dataset licence ↗"
              variant="quiet"
              onPress={() =>
                void openReviewedUrl(TRACKER_LICENSE_URL).catch(() =>
                  setError('The dataset licence could not be opened.'),
                )
              }
            />
          </View>
        </>
      )}
      <View aria-live="polite" aria-atomic>
        {error ? <Small>{error}</Small> : null}
      </View>
    </Card>
  );
}
