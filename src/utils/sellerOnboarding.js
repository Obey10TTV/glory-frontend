export const hasSellerIdentity = profile => Boolean(
  profile?.identityVerification?.status === 'verified'
  || profile?.documents?.some(document => document.type === 'identity' && document.status === 'approved')
)

export const sellerDashboardReady = user => Boolean(
  user?.isSeller && user.isEmailVerified !== false && user.twoFactorEnabled
  && user.sellerProfile?.brandName?.trim().length >= 2
  && hasSellerIdentity(user.sellerProfile)
  && user.sellerProfile.verificationStatus === 'verified'
)
