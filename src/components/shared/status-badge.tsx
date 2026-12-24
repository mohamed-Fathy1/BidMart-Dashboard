import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import type { MyFatoorahStatus, ShipmentStatus, ShippingCaseStatus } from '@/types/api'

type AccountStatus = 'active' | 'suspended' | 'banned' | 'pending_verification' | 'deleted'
type SellerStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'
type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED'
type VerificationStatus = 'pending' | 'approved' | 'rejected'
type AccountType = 'user_only' | 'upgraded_to_seller'

interface AccountBadgeProps {
  type?: 'account'
  status: AccountStatus
  className?: string
}

interface SellerBadgeProps {
  type: 'seller'
  status: SellerStatus
  className?: string
}

interface ApplicationBadgeProps {
  type: 'application'
  status: ApplicationStatus
  className?: string
}

interface VerificationBadgeProps {
  type: 'verification'
  status: VerificationStatus
  className?: string
}

interface BooleanBadgeProps {
  type: 'boolean'
  status: 'true' | 'false'
  className?: string
}

interface AccountTypeBadgeProps {
  type: 'accountType'
  status: AccountType
  className?: string
}

/** List/detail commercial registration verification (distinct from generic verification type) */
type ProviderVerificationStatus = 'pending_verification' | 'unverified' | 'verified'

interface ProviderVerificationBadgeProps {
  type: 'providerVerification'
  status: ProviderVerificationStatus
  className?: string
}

interface SellerVerifiedBadgeProps {
  type: 'sellerVerified'
  status: 'true' | 'false'
  className?: string
}

type ComplaintStatusValue = 'UNDER_REVIEW' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED'

interface ComplaintBadgeProps {
  type: 'complaint'
  status: ComplaintStatusValue
  className?: string
}

type SupportTicketStatusValue = 'NEW' | 'CONTACTED' | 'UNDER_REVIEW'

interface SupportTicketBadgeProps {
  type: 'supportTicket'
  status: SupportTicketStatusValue
  className?: string
}

type SupportTicketTypeValue =
  | 'COMPLAINT'
  | 'SUGGESTION'
  | 'INQUIRY'
  | 'ADVERTISEMENT'
  | 'OTHER'

interface SupportTicketTypeBadgeProps {
  type: 'supportTicketType'
  status: SupportTicketTypeValue
  className?: string
}

type SettlementStatusValue = 'NEW' | 'APPROVED' | 'REJECTED' | 'ADJUSTED'

interface SettlementBadgeProps {
  type: 'settlement'
  status: SettlementStatusValue
  className?: string
}

type WalletTxTypeValue =
  | 'TOP_UP'
  | 'ORDER_PAYMENT'
  | 'ORDER_REFUND'
  | 'SELLER_PAYOUT'
  | 'REFERRAL_CREDIT'
  | 'ADMIN_ADJUSTMENT'

interface WalletTxBadgeProps {
  type: 'walletTx'
  status: WalletTxTypeValue
  className?: string
}

/** Orders & Sales report groups (exhaustive partition of every order). */
type OrderGroupValue = 'COMPLETED' | 'CANCELLED' | 'IN_PROGRESS' | 'REFUNDED'

interface OrderGroupBadgeProps {
  type: 'orderGroup'
  status: OrderGroupValue
  className?: string
}

/** Financial Report fulfilment buckets (paid orders only). */
type FinancialBucketValue = 'COMPLETED' | 'IN_DELIVERY' | 'IN_PROGRESS'

interface FinancialBucketBadgeProps {
  type: 'financialBucket'
  status: FinancialBucketValue
  className?: string
}

type ShowStatusValue = 'SCHEDULED' | 'LIVE' | 'ENDED'

interface ShowBadgeProps {
  type: 'show'
  status: ShowStatusValue
  className?: string
}

/** Order drilldown lifecycle (live order detail statuses). */
type OrderStatusValue =
  | 'AWAITING_PAYMENT'
  | 'PENDING_CONFIRMATION'
  | 'PREPARING_PACKAGE'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUND_REQUESTED'
  | 'REFUNDED_FULL'
  | 'REFUNDED_PARTIAL'
  | 'REFUND_REJECTED'
  | 'PAYOUT_COMPLETE'

interface OrderStatusBadgeProps {
  type: 'orderStatus'
  status: OrderStatusValue
  className?: string
}

interface ShipmentBadgeProps {
  type: 'shipment'
  status: ShipmentStatus
  className?: string
}

interface ShippingCaseBadgeProps {
  type: 'shippingCase'
  status: ShippingCaseStatus
  className?: string
}

interface MyFatoorahBadgeProps {
  type: 'myFatoorah'
  status: MyFatoorahStatus
  className?: string
}

type StatusBadgeProps =
  | AccountBadgeProps
  | SellerBadgeProps
  | ApplicationBadgeProps
  | VerificationBadgeProps
  | BooleanBadgeProps
  | AccountTypeBadgeProps
  | ProviderVerificationBadgeProps
  | SellerVerifiedBadgeProps
  | ComplaintBadgeProps
  | SupportTicketBadgeProps
  | SupportTicketTypeBadgeProps
  | SettlementBadgeProps
  | WalletTxBadgeProps
  | OrderGroupBadgeProps
  | FinancialBucketBadgeProps
  | ShowBadgeProps
  | OrderStatusBadgeProps
  | ShipmentBadgeProps
  | ShippingCaseBadgeProps
  | MyFatoorahBadgeProps

interface StatusStyle {
  badge: string
  dot: string
}

/* ------------------------------------------------------------------ */
/*  Unified color palette — one color per semantic state               */
/*  positive = emerald, warning = amber, danger = red, neutral = stone */
/* ------------------------------------------------------------------ */

const positive: StatusStyle = { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/70', dot: 'bg-emerald-500' }
const warning: StatusStyle  = { badge: 'bg-amber-50 text-amber-700 border-amber-200/70',       dot: 'bg-amber-500' }
const danger: StatusStyle   = { badge: 'bg-red-50 text-red-700 border-red-200/70',             dot: 'bg-red-500' }
const neutral: StatusStyle  = { badge: 'bg-stone-100 text-stone-600 border-stone-200/70',       dot: 'bg-stone-400' }
const info: StatusStyle     = { badge: 'bg-blue-50 text-blue-700 border-blue-200/70',           dot: 'bg-blue-500' }
const accent: StatusStyle   = { badge: 'bg-violet-50 text-violet-700 border-violet-200/70',     dot: 'bg-violet-500' }

const accountStyles: Record<AccountStatus, StatusStyle> = {
  active:               positive,
  suspended:            warning,
  banned:               danger,
  pending_verification: warning,
  deleted:              neutral,
}

const sellerStyles: Record<SellerStatus, StatusStyle> = {
  PENDING:   warning,
  APPROVED:  positive,
  REJECTED:  danger,
  SUSPENDED: warning,
}

const applicationStyles: Record<ApplicationStatus, StatusStyle> = {
  PENDING:  warning,
  APPROVED: positive,
  REJECTED: danger,
}

const verificationStyles: Record<VerificationStatus, StatusStyle> = {
  pending:  warning,
  approved: positive,
  rejected: danger,
}

const booleanStyles: Record<'true' | 'false', StatusStyle> = {
  true:  positive,
  false: neutral,
}

const accountTypeStyles: Record<AccountType, StatusStyle> = {
  user_only:          neutral,
  upgraded_to_seller: neutral,
}

const providerVerificationStyles: Record<ProviderVerificationStatus, StatusStyle> = {
  pending_verification: warning,
  unverified:           neutral,
  verified:             positive,
}

const sellerVerifiedStyles: Record<'true' | 'false', StatusStyle> = {
  true:  positive,
  false: neutral,
}

const complaintStyles: Record<ComplaintStatusValue, StatusStyle> = {
  UNDER_REVIEW: warning,
  IN_PROGRESS:  info,
  RESOLVED:     positive,
  REJECTED:     danger,
}

const supportTicketStyles: Record<SupportTicketStatusValue, StatusStyle> = {
  NEW:          info,
  CONTACTED:    warning,
  UNDER_REVIEW: positive,
}

const supportTicketTypeStyles: Record<SupportTicketTypeValue, StatusStyle> = {
  COMPLAINT:     danger,
  SUGGESTION:    accent,
  INQUIRY:       info,
  ADVERTISEMENT: warning,
  OTHER:         neutral,
}

const settlementStyles: Record<SettlementStatusValue, StatusStyle> = {
  NEW:      warning,
  APPROVED: positive,
  REJECTED: danger,
  ADJUSTED: info,
}

const walletTxStyles: Record<WalletTxTypeValue, StatusStyle> = {
  TOP_UP:           positive,
  ORDER_PAYMENT:    info,
  ORDER_REFUND:     accent,
  SELLER_PAYOUT:    neutral,
  REFERRAL_CREDIT:  accent,
  ADMIN_ADJUSTMENT: warning,
}

const orderGroupStyles: Record<OrderGroupValue, StatusStyle> = {
  COMPLETED:   positive,
  CANCELLED:   neutral,
  IN_PROGRESS: info,
  REFUNDED:    warning,
}

const financialBucketStyles: Record<FinancialBucketValue, StatusStyle> = {
  COMPLETED:   positive,
  IN_DELIVERY: info,
  IN_PROGRESS: warning,
}

const showStyles: Record<ShowStatusValue, StatusStyle> = {
  SCHEDULED: info,
  LIVE:      positive,
  ENDED:     neutral,
}

const orderStatusStyles: Record<OrderStatusValue, StatusStyle> = {
  AWAITING_PAYMENT:     warning,
  PENDING_CONFIRMATION: warning,
  PREPARING_PACKAGE:    info,
  SHIPPED:              info,
  DELIVERED:            positive,
  CANCELLED:            neutral,
  REFUND_REQUESTED:     warning,
  REFUNDED_FULL:        accent,
  REFUNDED_PARTIAL:     accent,
  REFUND_REJECTED:      danger,
  PAYOUT_COMPLETE:      positive,
}

// Emerald is reserved for DELIVERED; every in-transit state stays blue.
const shipmentStyles: Record<ShipmentStatus, StatusStyle> = {
  OPEN:               neutral,
  CREATION_FAILED:    danger,
  READY_TO_SHIP:      info,
  SHIPPED:            info,
  OUT_FOR_DELIVERY:   info,
  HELD_AT_CUSTOMS:    warning,
  DELIVERED:          positive,
  DELIVERY_FAILED:    danger,
  RETURNED_TO_SELLER: warning,
  CANCELLED:          neutral,
}

const shippingCaseStyles: Record<ShippingCaseStatus, StatusStyle> = {
  OPEN:     warning,
  RESOLVED: neutral,
}

const myFatoorahStyles: Record<MyFatoorahStatus, StatusStyle> = {
  SUCCESS: positive,
  PENDING: warning,
  FAILED:  danger,
  EXPIRED: neutral,
}

const fallbackStyle: StatusStyle = neutral

function getStyle(status: string, type: StatusBadgeProps['type']): StatusStyle {
  switch (type) {
    case 'seller':
      return sellerStyles[status as SellerStatus] ?? fallbackStyle
    case 'application':
      return applicationStyles[status as ApplicationStatus] ?? fallbackStyle
    case 'verification':
      return verificationStyles[status as VerificationStatus] ?? fallbackStyle
    case 'boolean':
      return booleanStyles[status as 'true' | 'false'] ?? fallbackStyle
    case 'accountType':
      return accountTypeStyles[status as AccountType] ?? fallbackStyle
    case 'providerVerification':
      return providerVerificationStyles[status as ProviderVerificationStatus] ?? fallbackStyle
    case 'sellerVerified':
      return sellerVerifiedStyles[status as 'true' | 'false'] ?? fallbackStyle
    case 'complaint':
      return complaintStyles[status as ComplaintStatusValue] ?? fallbackStyle
    case 'supportTicket':
      return supportTicketStyles[status as SupportTicketStatusValue] ?? fallbackStyle
    case 'supportTicketType':
      return supportTicketTypeStyles[status as SupportTicketTypeValue] ?? fallbackStyle
    case 'settlement':
      return settlementStyles[status as SettlementStatusValue] ?? fallbackStyle
    case 'walletTx':
      return walletTxStyles[status as WalletTxTypeValue] ?? fallbackStyle
    case 'orderGroup':
      return orderGroupStyles[status as OrderGroupValue] ?? fallbackStyle
    case 'financialBucket':
      return financialBucketStyles[status as FinancialBucketValue] ?? fallbackStyle
    case 'show':
      return showStyles[status as ShowStatusValue] ?? fallbackStyle
    case 'orderStatus':
      return orderStatusStyles[status as OrderStatusValue] ?? fallbackStyle
    case 'shipment':
      return shipmentStyles[status as ShipmentStatus] ?? fallbackStyle
    case 'shippingCase':
      return shippingCaseStyles[status as ShippingCaseStatus] ?? fallbackStyle
    case 'myFatoorah':
      return myFatoorahStyles[status as MyFatoorahStatus] ?? fallbackStyle
    case 'account':
    default:
      return accountStyles[status as AccountStatus] ?? fallbackStyle
  }
}

function getI18nKey(status: string, type: StatusBadgeProps['type']): string {
  if (type === 'boolean') {
    return status === 'true' ? 'components:status.enabled' : 'components:status.disabled'
  }
  if (type === 'providerVerification') {
    return `components:provider_verification.${status}`
  }
  if (type === 'sellerVerified') {
    return status === 'true'
      ? 'components:status.verified'
      : 'components:status.unverified'
  }
  if (type === 'complaint') {
    return `complaints:status.${status.toLowerCase()}`
  }
  if (type === 'supportTicket') {
    return `supportTickets:status.${status}`
  }
  if (type === 'supportTicketType') {
    return `supportTickets:message_type.${status}`
  }
  if (type === 'settlement') {
    return `withdrawals:status_options.${status}`
  }
  if (type === 'walletTx') {
    return `wallet:tx_type.${status}`
  }
  if (type === 'orderGroup') {
    return `reports:order_group.${status}`
  }
  if (type === 'financialBucket') {
    return `reports:financial_bucket.${status}`
  }
  if (type === 'show') {
    return `reports:show_status.${status}`
  }
  if (type === 'orderStatus') {
    return `reports:order_status.${status}`
  }
  if (type === 'shipment') {
    return `shipping:status.${status}`
  }
  if (type === 'shippingCase') {
    return `shipping:case_status.${status}`
  }
  if (type === 'myFatoorah') {
    return `reports:myfatoorah_status.${status}`
  }
  return `components:status.${status}`
}

export function StatusBadge({ status, type = 'account', className }: StatusBadgeProps) {
  const { t } = useTranslation()
  const style = getStyle(status, type)

  return (
    <span
      data-slot="status-badge"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border ps-2 pe-2.5 py-0.5 text-xs font-medium whitespace-nowrap leading-5',
        style.badge,
        className,
      )}
    >
      <span aria-hidden className={cn('size-1.5 rounded-full shrink-0', style.dot)} />
      {t(getI18nKey(status, type))}
    </span>
  )
}
