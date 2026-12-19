import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { ChoiceGroup, NavBar, Sheet } from "@/components/controls";
import { TextLink } from "@/components/passcode-pad";
import { RowGroup, SettingsRow } from "@/components/rows";
import { Screen } from "@/components/screen";
import { Button, Card, Divider, Icon, Pill, Txt } from "@/components/ui";
import { memberById } from "@/domain/ajo";
import { shortDate } from "@/domain/dates";
import {
  CANCEL_REASON,
  entryDate,
  findEntry,
  firstId,
  latestVersion,
} from "@/domain/entries";
import { methodLabel } from "@/domain/format";
import { recordedAt } from "@/domain/receipt";
import type { CancelReason } from "@/domain/types";
import { useMoney } from "@/store/hooks";
import { useStore } from "@/store/store";
import { useTheme } from "@/theme/theme";

type Why = Exclude<CancelReason, "corrected">;

/** One ledger entry: what was recorded, and the way to correct or cancel it. Nothing is ever deleted. */
export default function EntryScreen() {
  const { id: asked } = useLocalSearchParams<{ id: string }>();
  const { data, group, cancelRecord } = useStore();
  const money = useMoney();
  const { colors } = useTheme();
  // Opened on a live entry that is then corrected (Edit Entry, then back here): show the corrected one.
  const [openedLive] = useState(() => !findEntry(data, asked)?.cancelled);
  const id = openedLive ? latestVersion(data, asked) : asked;
  const found = findEntry(data, id);
  const g = found && group(found.record.groupId);
  const [fixing, setFixing] = useState(false);
  const [why, setWhy] = useState<Why>("duplicate");

  if (!found || !g) {
    return (
      <Screen header={<NavBar title="Entry" onBack={() => router.back()} />}>
        <Txt
          variant="body"
          color="textSecondary"
          align="center"
          style={{ marginTop: 40 }}
        >
          This entry is no longer on this phone.
        </Txt>
      </Screen>
    );
  }

  const { kind, record: rec, cancelled } = found;
  const m = memberById(g, rec.memberId);
  const signed = money(kind === "in" ? rec.amount : -rec.amount, {
    sign: true,
  });
  const note = kind === "in" ? found.record.note : undefined;
  const replacement = cancelled?.replacedBy
    ? latestVersion(data, cancelled.replacedBy)
    : undefined;
  const rows = [
    { label: kind === "in" ? "Member" : "Paid to", value: m?.name ?? "Member" },
    { label: "Method", value: methodLabel[rec.method] },
    {
      label: "Date",
      value: entryDate(rec.paidOn, recordedAt(firstId(data, rec.id))),
    },
    { label: kind === "in" ? "Recorded by" : "Paid by", value: "You" },
    ...(note ? [{ label: "Note", value: note }] : []),
    ...(cancelled
      ? [
          {
            label: cancelled.reason === "corrected" ? "Corrected" : "Cancelled",
            value: shortDate(cancelled.on),
          },
        ]
      : []),
  ];

  let caption =
    "Entries can’t be deleted. Cancelling one takes it out of the totals, and the ledger keeps it, marked, so the history stays complete.";
  if (cancelled?.reason === "corrected")
    caption =
      "This entry was corrected. It no longer counts in any total; the corrected entry replaced it.";
  else if (cancelled)
    caption =
      "This entry was cancelled. It no longer counts in any total, and stays here so the history is complete.";
  else if (rec.corrects)
    caption =
      "This entry corrects an earlier one. The original stays in the ledger, marked as corrected.";

  const doCancel = () => {
    cancelRecord(rec.id, why);
    setFixing(false);
    router.back();
  };

  return (
    <Screen
      header={<NavBar title="Entry" onBack={() => router.back()} />}
      footer={
        cancelled ? (
          replacement &&
          findEntry(data, replacement) &&
          !findEntry(data, replacement)?.cancelled ? (
            <Button
              label="See Corrected Entry"
              kind="soft"
              onPress={() =>
                router.replace({
                  pathname: "/entry",
                  params: { id: replacement },
                })
              }
            />
          ) : undefined
        ) : (
          <View style={{ gap: 10 }}>
            <Button
              label="Share Receipt"
              onPress={() =>
                router.push({ pathname: "/receipt", params: { id: rec.id } })
              }
            />
            <Button
              label="Correct or Cancel"
              kind="soft"
              disabled={g.sample}
              onPress={() => setFixing(true)}
            />
          </View>
        )
      }
    >
      <Animated.View
        entering={FadeIn.duration(200)}
        style={{ alignItems: "center", gap: 8, paddingTop: 8 }}
      >
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: cancelled
              ? colors.subtle
              : kind === "in"
                ? colors.brandTint
                : colors.subtle,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon
            name={kind === "in" ? "arrowIn" : "arrowOut"}
            size={22}
            color={
              cancelled
                ? "textSecondary"
                : kind === "in"
                  ? "textBrand"
                  : "textPrimary"
            }
          />
        </View>
        <Txt
          variant="number40"
          color={
            cancelled
              ? "textSecondary"
              : kind === "in"
                ? "textBrand"
                : "textPrimary"
          }
          style={cancelled ? { textDecorationLine: "line-through" } : undefined}
        >
          {signed}
        </Txt>
        <Txt variant="caption" color="textSecondary" align="center">
          {kind === "in" ? "Contribution" : "Payout"} · Round {rec.round} ·{" "}
          {g.name}
        </Txt>
        {cancelled && (
          <Pill
            label={
              cancelled.reason === "corrected"
                ? "Corrected"
                : `Cancelled · ${CANCEL_REASON[cancelled.reason]}`
            }
            tone={cancelled.reason === "corrected" ? "neutral" : "late"}
          />
        )}
      </Animated.View>

      <Card
        padded={false}
        style={{ paddingHorizontal: 16, paddingVertical: 4 }}
      >
        {rows.map((r, i) => (
          <View key={r.label}>
            {i > 0 && <Divider inset={0} />}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 16,
                minHeight: 44,
                paddingVertical: 8,
              }}
            >
              <Txt variant="caption" color="textSecondary">
                {r.label}
              </Txt>
              <Txt variant="body" align="right" style={{ flexShrink: 1 }}>
                {r.value}
              </Txt>
            </View>
          </View>
        ))}
      </Card>

      <Txt variant="caption" color="textSecondary">
        {g.sample
          ? "This is a sample group, so its entries can’t be changed."
          : caption}
      </Txt>

      <Sheet
        open={fixing}
        onClose={() => setFixing(false)}
        title="Fix this entry"
        centerTitle
      >
        <View style={{ gap: 16 }}>
          <RowGroup>
            <SettingsRow
              icon="pencil"
              label="Correct Amount or Details"
              onPress={() => {
                setFixing(false);
                router.push({
                  pathname: "/record",
                  params: { groupId: g.id, edit: rec.id },
                });
              }}
            />
            <SettingsRow icon="trash" label="Cancel Entry" danger />
          </RowGroup>
          <View style={{ gap: 8 }}>
            <Txt variant="caption" color="textSecondary">
              Why cancel?
            </Txt>
            <ChoiceGroup<Why>
              label="Why cancel?"
              value={why}
              onChange={setWhy}
              fill={false}
              options={[
                { value: "duplicate", label: "Duplicate" },
                { value: "wrong-member", label: "Wrong Member" },
                { value: "other", label: "Other" },
              ]}
            />
          </View>
          <Txt variant="caption" color="textSecondary">
            This takes{" "}
            {money(kind === "in" ? rec.amount : -rec.amount, {
              sign: true,
            }).replace(/^\+/, "")}{" "}
            out of the totals. The original stays visible, marked as cancelled.
          </Txt>
          <View style={{ gap: 4 }}>
            <Button
              label="Cancel This Entry"
              kind="danger"
              onPress={doCancel}
            />
            <TextLink label="Keep Entry" onPress={() => setFixing(false)} />
          </View>
        </View>
      </Sheet>
    </Screen>
  );
}
