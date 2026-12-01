import { useEffect, useMemo, useState } from 'react';

import { STORAGE_KEYS } from '@grape/core';
import { PageShell } from '@grape/ui';

import type { ApprovalRecord } from '../../shared/models';

import { sendRuntimeMessage } from '../../shared/chrome';
import { ApprovalView } from './ApprovalView';
import { mountPage } from '../lib';

function ApprovalPage() {
  const [approval, setApproval] = useState<ApprovalRecord | null>(null);

  const approvalId = useMemo(() => new URLSearchParams(window.location.search).get('approvalId'), []);

  useEffect(() => {
    if (!approvalId) {
      return;
    }
    let active = true, revision = 0;
    const listener: Parameters<typeof chrome.storage.onChanged.addListener>[0] = (changes, area) => {
      if (area !== 'local' || !changes[STORAGE_KEYS.approvals]) return;
      revision++;
      const records = changes[STORAGE_KEYS.approvals].newValue as Record<string, ApprovalRecord> | undefined;
      if (active && records?.[approvalId]) setApproval(records[approvalId]);
    };
    chrome.storage.onChanged.addListener(listener);
    const initialRevision = revision;
    void sendRuntimeMessage<ApprovalRecord | undefined>({ type: 'approval_get', approvalId }).then(result => { if (active && revision === initialRevision) setApproval(result ?? null); });
    return () => { active = false; chrome.storage.onChanged.removeListener(listener); };
  }, [approvalId]);

  if (!approvalId) {
    return (
      <PageShell title="Missing approval" subtitle="This approval request is missing an identifier." />
    );
  }

  if (!approval) {
    return (
      <PageShell title="Waiting for request" subtitle="The approval request may have been resolved already." />
    );
  }

  return (
    <PageShell
      title="Review request"
      subtitle="Check the origin, network, and requested action before approving."
    >
      <ApprovalView approvalId={approvalId} approval={approval} />
    </PageShell>
  );
}

mountPage(<ApprovalPage />);
