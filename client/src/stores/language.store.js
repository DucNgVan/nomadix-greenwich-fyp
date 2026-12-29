import { create } from 'zustand';

export const LANGUAGE_STORAGE_KEY = 'nomadix_language';

export const TRANSLATIONS = {
  en: {
    'nav.flights': 'Flights',
    'nav.hotels': 'Hotels',
    'nav.explore': 'Explore',
    'nav.plan': 'Plan',
    'nav.profile': 'Profile',
    'explore.eyebrow': 'DISCOVER WORLDWIDE',
    'explore.title': 'Explore',
    'explore.tab.plans': 'Plans',
    'explore.tab.locate': 'Locate',
    'explore.searchPlaceholder': 'Search community blueprints or cities...',
    'explore.locatePlaceholder': 'Search attractions, cafes, landmarks...',
    'explore.locateSearchPlaceholder': 'Search any city or landmark on Locate...',
    'explore.locateFind': 'Find',
    'explore.locateSearching': 'Searching places on Locate...',
    'explore.locateEmptyTitle': 'Explore Worldwide Locations',
    'explore.locateEmptyDesc': 'Pick a destination above or search any city to discover verified attractions and favorite places for your next plan.',
    'explore.cat.all': 'All',
    'explore.cat.landmark': 'Sights',
    'explore.cat.food': 'Food',
    'explore.cat.nature': 'Nature',
    'explore.cat.culture': 'Culture',
    'explore.cat.beach': 'Beaches',
    'explore.cat.drinks': 'Drinks',
    'explore.cat.museum': 'Museum',
    'explore.cat.stay': 'Stay',
    'explore.cat.shopping': 'Shopping',
    'flights.eyebrow': 'WORLDWIDE AIRPORTS',
    'flights.title': 'Flights',
    'flights.searchCta': 'Search Flights',
    'hotels.eyebrow': 'CURATED GLOBAL STAYS',
    'hotels.title': 'Hotels',
    'hotels.searchCta': 'Search Hotels',
    'plan.eyebrow': 'ITINERARY & SQUAD',
    'plan.title': 'Travel Plan',
    'plan.newTrip': 'Plan New Trip',
    'plan.readiness.eyebrow': 'TRAVEL READINESS',
    'plan.readiness.question': 'Have you booked your flight or stay yet?',
    'plan.readiness.bookFlight': 'Quick Book Flight',
    'plan.readiness.bookHotel': 'Quick Book Hotel',
    'plan.tabs.itinerary': 'Itinerary',
    'plan.tabs.expenses': 'Expenses',
    'plan.tabs.chat': 'Chat',
    'plan.tabs.manage': 'Manage',
    'plan.overviewTitle': 'Trip Overview',
    'plan.viewList': 'List',
    'plan.viewMap': 'Map',
    'plan.dayLabel': 'Day',
    'plan.addStop': 'Add Stop',
    'plan.optimizeDay': 'Optimize Day',
    'plan.optimalRoute': 'Optimal Route',
    'plan.concierge': 'Travel notes',
    'plan.criticVerified': 'Critic Verified',
    'plan.stops': 'stops',
    'plan.scheduledStops': 'scheduled stops',
    'plan.days': 'Days',
    'plan.totalKm': 'km total',
    'plan.private': 'Private',
    'plan.public': 'Public',
    'plan.privacyShare': 'Privacy & Share',
    'plan.viewOnly': 'View Only',
    'plan.dayByDay': 'Day-by-Day Schedule',
    'plan.interactiveMap': 'Interactive Route Map',
    'plan.completed': 'Completed',
    'plan.checkedOff': 'scheduled stops checked off',
    'plan.depart': 'Depart',
    'plan.diningStop': 'Dining',
    'plan.directions': 'Directions',
    'plan.swap': 'Swap',
    'plan.undo': 'Undo',
    'plan.routeUpdated': 'Route updated & re-optimized.',
    'plan.addPhoto': 'Add Photo',
    'plan.details': 'Details',
    'plan.statusReady': 'Ready',
    'plan.statusLive': 'LIVE',
    'plan.statusDraft': 'Draft',
    'explore.allPaces': 'All Paces',
    'explore.paceRelaxed': 'Relaxed (2-3/day)',
    'explore.paceBalanced': 'Balanced (3-4/day)',
    'explore.pacePacked': 'Packed (5-6/day)',
    'explore.allCities': 'All Cities',
    'explore.noPublicTrips': 'No Public Trips Found',
    'explore.noPublicTripsDesc': 'Every trip starts Private by default. Open any trip in Plan, tap Privacy, and opt in to share your itinerary.',
    'explore.openMyTrips': 'Open My Trips',
    'explore.loadingTrips': 'Loading Explore trips...',
    'explore.searchCityPlanPlaceholder': 'Search city, plan, or exact email...',
    'meal.breakfast': 'Breakfast',
    'meal.lunch': 'Lunch',
    'meal.dinner': 'Dinner',
    'quickbook.eyebrow': 'IN-PLAN QUICK BOOK · STAY IN YOUR ITINERARY',
    'quickbook.confirmFlight': 'Confirm Flight & Link to Plan',
    'quickbook.confirmHotel': 'Confirm Stay & Attach to Plan',
    'profile.eyebrow': 'ACCOUNT & PREFERENCES',
    'profile.title': 'Profile',
    'settings.appearance': 'APPEARANCE & THEME',
    'settings.lightMode': 'Light Mode',
    'settings.darkMode': 'Dark Mode',
    'settings.currency': 'DISPLAY CURRENCY',
    'settings.language': 'APPLICATION LANGUAGE',
    'settings.logout': 'Log Out',
    'flights.bookingEyebrow': 'BOOKING',
    'flights.findTitle': 'Find Flights',
    'flights.oneWay': 'One-Way',
    'flights.roundTrip': 'Round-Trip',
    'flights.fromOrigin': 'From (Origin Airport)',
    'flights.toDest': 'To (Destination Airport)',
    'flights.originPlaceholder': 'City or IATA (e.g. Zurich, ZRH, SGN)',
    'flights.destPlaceholder': 'City or IATA (e.g. Da Nang, DAD, NRT)',
    'flights.swapAria': 'Swap origin and destination',
    'flights.depart': 'Depart',
    'flights.return': 'Return',
    'flights.passengers': 'Passengers',
    'flights.cabin': 'Cabin',
    'flights.searching': 'Searching...',
    'flights.allStops': 'All Stops',
    'flights.directOnly': 'Direct Only',
    'flights.oneStop': '1 Stop',
    'flights.sortLabel': 'Sort:',
    'flights.cheapest': 'Cheapest',
    'flights.fastest': 'Fastest',
    'flights.available': 'Available flights',
    'flights.resultsCount': 'results',
    'flights.noMatch': 'No flights matching your filter criteria',
    'flights.resetFilters': 'Reset Filters',
    'flights.trendingTitle': 'Trending Flight Deals',
    'flights.trendingSub': 'Hot deals & live lowest fares · click any card to search instantly',
    'flights.lowestFare': 'LOWEST FARE',
    'flights.searchDeals': 'Search deals',
    'flights.popularTitle': 'Popular Direct Routes',
    'flights.popularSub': 'Fastest non-stop corridors with instant availability',
    'flights.returnToPlan': 'Return to Plan',
    'flights.attachReturnPlan': 'Attach & Return to Plan',
    'flights.viewMyTickets': 'View My Tickets',
    'flights.done': 'Done',
    'flights.ticketIssued': 'E-Ticket & Boarding Pass Issued!',
    'flights.stepFare': '1. Fare',
    'flights.stepPassenger': '2. Passenger',
    'flights.stepSeat': '3. A321 Seat',
    'flights.stepPayment': '4. Payment',
    'flights.back': 'Back',
    'flights.continue': 'Continue',
    'flights.confirmIssue': 'Confirm & Issue Ticket',
    'flights.proceedVnpay': 'Proceed to VNPay',
    'flights.authorizing': 'Authorizing...',
    'wizard.eyebrow': '5-Step AI Trip Wizard · Worldwide Coverage',
    'wizard.title': 'Build a Multi-Agent Itinerary',
    'wizard.createTripTitle': 'Create Trip',
    'wizard.whereHeading': 'Where do you want to go?',
    'wizard.whereShort': 'Where?',
    'wizard.whenShort': 'When?',
    'wizard.guestNotice': 'Guest mode is read-only for itineraries. Sign in with an account to generate and save AI plans.',
    'wizard.stepDest': '1. Destination',
    'wizard.stepStay': '2. Stay',
    'wizard.stepPace': '3. Pace & Squad',
    'wizard.stepSpots': '4. Spots',
    'wizard.stepLaunch': '5. Launch',
    'wizard.destLabel': 'Destination City (135,000+ cities worldwide)',
    'wizard.searchCityPlaceholder': 'Search any city worldwide (Da Nang, Reykjavik, Lisbon, Bali, Cusco...)',
    'wizard.searchCityMobilePlaceholder': 'Search for a destination worldwide...',
    'wizard.allCountries': 'All Countries',
    'wizard.selectCountry': 'Select Country',
    'wizard.startDate': 'Start Date',
    'wizard.durationDays': 'Duration (Days)',
    'wizard.howManyDays': 'How many days?',
    'wizard.customTitle': 'Custom Trip Title (Optional)',
    'wizard.customTitlePlaceholder': 'e.g. Summer Coast Squad 2027',
    'wizard.trendingWorld': 'Trending Picks Worldwide',
    'wizard.trending': 'Trending',
    'wizard.oneTapSelect': '1-Tap Select',
    'wizard.savedFromExplore': 'Saved from Explore',
    'wizard.stayBreakfastQuestion': 'Does your stay include daily breakfast?',
    'wizard.stayBreakfastDesc': 'We ensure 3 meals every day — eating breakfast at your hotel or scheduling authentic morning spots nearby.',
    'wizard.breakfastYes': 'Yes, Eat at Hotel',
    'wizard.breakfastNo': 'No, Plan Local Breakfast',
    'wizard.travelStyle': 'Travel Style',
    'wizard.solo': 'Solo',
    'wizard.group': 'Group',
    'wizard.budgetPerPerson': 'Budget / Person (VND)',
    'wizard.tripPace': 'Trip Pace',
    'wizard.vibesLabel': 'Interests & Vibes',
    'wizard.travelers': 'Travelers',
    'wizard.anchorsLabel': 'Fixed Anchor Points (optional)',
    'wizard.anchorsPlaceholder': 'e.g. Check-in 14:00, Dragon Bridge 20:00',
    'wizard.constraintsLabel': 'Strict Preferences & Constraints (dietary, mobility, vibe notes)',
    'wizard.constraintsPlaceholder': 'e.g. Vegetarian only, no seafood, avoid steep stairs, love sunrise spots',
    'wizard.spotsHint': 'Tap highlights to pin must-include stops',
    'wizard.discoveringPlaces': 'Discovering real places...',
    'wizard.boardingHeader': 'NOMADIX BOARDING PASS · AI EDITION',
    'wizard.coPlannerRole': 'Squad Co-Planner Role',
    'wizard.roleEditor': 'Editor',
    'wizard.roleViewer': 'Viewer',
    'wizard.back': 'Back',
    'wizard.cancel': 'Cancel',
    'wizard.nextStep': 'Next Step',
    'wizard.generateCta': 'Generate with 5-Agent AI',
    'expenses.totalSquadSpend': 'Total Squad Spend',
    'expenses.exportCsv': 'Export CSV',
    'expenses.exportReport': 'Export Report',
    'expenses.addExpense': 'Add Expense',
    'expenses.greedyTitle': 'Greedy Settle-Up Plan (Min Transfers)',
    'expenses.allSettled': 'All squad balances are settled! Zero pending transfers.',
    'expenses.settle': 'Settle',
    'expenses.ledger': 'Expense Ledger',
    'expenses.noBills': 'No shared bills logged yet.',
    'expenses.logBill': 'Log Shared Bill',
    'expenses.splitEqual': 'Equal',
    'expenses.splitExact': 'By Amount',
    'expenses.splitItemized': 'By Items',
    'expenses.description': 'Description',
    'expenses.category': 'Category',
    'expenses.paidBy': 'Paid By',
    'expenses.totalAmount': 'Total Amount (VND)',
    'expenses.attachReceipt': 'Attach Receipt Photo',
    'expenses.receiptAttached': 'Receipt Attached ✓',
    'expenses.saveExpense': 'Save Expense',
    'expenses.saving': 'Saving...',
    'expenses.addLineItem': '+ Add Line Item',
    'chat.title': 'Private Squad Chat',
    'chat.subtitle': 'Encrypted room strictly for invited trip members · Real-time Socket.IO',
    'chat.squadOnly': 'Squad Only',
    'chat.emptySubtitle': 'Start coordinating meeting spots, photos & live GPS pins with your squad.',
    'chat.composerPlaceholder': 'Message your squad...',
    'chat.send': 'Send',
    'chat.camera': 'Camera',
    'chat.photoLibrary': 'Photo Library',
    'manage.pendingTitle': 'Join Requests Pending Your Approval',
    'manage.pendingDesc': 'Travelers joining via Share Link or Invite Code wait here until you approve.',
    'manage.approve': 'Approve',
    'manage.reject': 'Reject',
    'manage.viewOnlyTitle': 'View-Only Access',
    'manage.viewOnlyDesc': 'Ask the trip owner to switch your role to Editor to invite members, edit packing, or log expenses.',
    'manage.inviteCodeLabel': 'Invite Code',
    'manage.shareLink': 'Share Link',
    'manage.copiedLink': 'Copied Link',
    'manage.inviteByEmail': 'Invite by Exact Email',
    'manage.inviteEmailPlaceholder': 'Enter exact registered email...',
    'manage.inviteBtn': 'Invite',
    'manage.squadMembers': 'Squad Members',
    'manage.kick': 'Kick',
    'manage.tripManagement': 'Trip Management',
    'manage.deletePlan': 'Delete Plan',
    'manage.leaveTrip': 'Leave Trip',
    'manage.packingChecklist': 'Collaborative Packing Checklist',
    'manage.packingPlaceholder': 'Add gear, documents, clothing...',
    'manage.assignTo': 'Assign to (select multiple):',
    'manage.add': 'Add',
    'manage.emptyPacking': 'No items in your trip packing list yet.',
    'manage.cancel': 'Cancel',
    'stopModal.hours': 'Hours:',
    'stopModal.pick': 'Highlight / Pick:',
    'stopModal.insiderTip': 'Insider Tip:',
    'stopModal.rainyBackup': 'Rainy-Day Indoor Backup:',
    'stopModal.captionPlaceholder': 'Optional memory caption...',
    'stopModal.uploading': 'Uploading to R2...',
    'stopModal.markDone': 'Mark Done',
    'stopModal.squadPhotos': 'Squad Check-In Photos',
    'stopModal.noPhotos': 'No private squad photos attached to this stop yet.',
    'locateModal.cardPrefix': 'Location Card',
    'locateModal.detailsTitle': 'Location Details',
    'locateModal.loadingPhotos': 'Loading community & Locate photos...',
    'locateModal.favorite': 'Favorite',
    'locateModal.saved': 'Saved',
    'locateModal.communityPhoto': 'Community Photo',
    'locateModal.locatePhoto': 'Locate Photo',
    'locateModal.noPhotos': 'No photos available for this location',
    'locateModal.localHighlights': 'LOCAL HIGHLIGHTS',
    'auth.heroLine1': 'Travel together.',
    'auth.heroLine2': 'Split nothing',
    'auth.heroLine3': 'but joy.',
    'auth.heroSub': 'Flights, stays, shared itineraries and smart expense splitting.',
    'auth.emailLabel': 'Email Address',
    'auth.emailPlaceholder': 'Enter your email (e.g. traveler@example.com)',
    'auth.passwordLabel': 'Password',
    'auth.passwordPlaceholder': 'Enter your password (e.g. ••••••••)',
    'auth.forgotPassword': 'Forgot Password?',
    'auth.loginBtn': 'Login',
    'auth.loggingIn': 'Logging in...',
    'auth.orContinue': 'or continue with',
    'auth.googleContinue': 'Continue with Google',
    'auth.guestContinue': 'Continue as guest (Viewer)',
    'auth.noAccount': "Don't have an account?",
    'auth.signUp': 'Sign Up',
    'auth.createAccountLabel': 'Create Account',
    'auth.regHero1': 'Join the squad.',
    'auth.regHero2': 'Share the journey.',
    'auth.regHeroSub': 'Create an account to start planning and splitting expenses seamlessly.',
    'auth.fullName': 'Full Name',
    'auth.fullNamePlaceholder': 'Full Name (e.g. John Doe)',
    'auth.dob': 'Date of Birth',
    'auth.phoneNumber': 'Phone Number',
    'auth.confirmPassword': 'Confirm Password',
    'auth.confirmPlaceholder': 'Re-enter to confirm (e.g. ••••••••)',
    'auth.haveAccount': 'Already have an account?',
    'auth.backToSignIn': 'Back to Sign In',
    'auth.backToLogin': 'Back to Login',
    'auth.forgotTitle': 'Reset Password',
    'auth.sendCode': 'Send Verification Code',
    'auth.verifyCode': 'Verify Code',
    'auth.updatePassword': 'Update Password',
    'auth.newPassword': 'New Password',
    'auth.saveNewPassword': 'Save New Password',
    'auth.googleFailed': 'Google Sign-In Failed',
    'auth.completingGoogle': 'Completing Google Sign-In...',
    'auth.returningApp': 'Returning to Nomadix...',
    'auth.openApp': 'Open Nomadix App',
    'otp.resendCode': 'Resend Code',
    'otp.resendLink': 'Resend Link',
    'otp.confirm': 'Confirm',
    'otp.cancel': 'Cancel',
    'profile.statTrips': 'Trips',
    'profile.shortEyebrow': 'ACCOUNT',
    'profile.statCheckins': 'Check-ins',
    'profile.statBadges': 'Badges',
    'profile.groupServices': 'SERVICES & BOOKINGS',
    'profile.groupPayment': 'PAYMENT & FINANCE',
    'profile.groupSystem': 'SYSTEM & SUPPORT',
    'profile.menuTickets': 'My Tickets',
    'profile.menuBookings': 'My Bookings',
    'profile.menuSaved': 'Saved & Favorites',
    'profile.menuPayments': 'Payment Methods',
    'profile.menuAccount': 'Account Settings',
    'profile.menuPreferences': 'Preferences & Settings',
    'profile.menuHelp': 'Help & Support',
    'profile.menuLegal': 'Legal & Privacy',
    'manage.deleteConfirmPrefix': 'Delete',
    'manage.deleteConfirmDesc': 'This action permanently deletes the plan and cannot be undone.',
    'manage.deleteMemberDesc': 'Permanently delete this itinerary and remove access for all squad members.',
    'manage.leaveTripDesc': 'Remove yourself from this shared squad trip.',
    'flights.autoSynced': 'Auto-synced from your Nomadix profile',
    'flights.passportName': 'Full Name (as on Passport)',
    'flights.ticketEmail': 'E-Ticket Delivery Email',
    'flights.savedCardStripe': 'Saved Card / Stripe',
    'flights.addPaymentCard': 'Add Payment Card',
    'flights.cardNumberPlaceholder': 'Card number (e.g. 4242 4242 4242 4242)',
    'flights.cardHolderPlaceholder': 'Cardholder Name',
    'flights.cardExpiryPlaceholder': 'Expiry (MM/YY)',
    'flights.saveCard': 'Save Card',
    'flights.vnpayTitle': 'VNPay Secure Sandbox Checkout',
    'flights.vnpayDesc': 'Supports domestic ATM/NAPAS (NCB test card), Visa, Mastercard, JCB, and VNPAY-QR. You will return to Nomadix automatically once verified.',
    'flights.totalDue': 'Total Due',
    'flights.totalLabel': 'Total',
    'auth.pwRuleLen': 'At least 8 characters',
    'auth.pwRuleUpper': 'At least 1 uppercase letter',
    'auth.pwRuleSpecial': 'At least 1 special character',
    'auth.backToDetails': 'Back to Details',
    'auth.firebaseSentTitle': 'Firebase Verification Link Sent',
    'auth.iveVerifiedEmail': "I've Verified My Email",
    'auth.resendVerificationLink': 'Resend Verification Link',
    'auth.verifyCreateBtn': 'Verify & Create Account',
    'otp.verifyEmailTitle': 'Verify Your Email',
    'otp.accountVerifyTitle': 'Account Verification',
    'otp.firebaseSub': 'We sent a real verification link via Firebase to:',
    'otp.codeSub': 'A 6-digit verification code has been sent to:',
    'otp.firebaseStep1': '1. Open your inbox (or Spam folder) and tap the Firebase verification link.',
    'otp.firebaseStep2': '2. Return to Nomadix and tap "I\'ve Verified My Email" below.',
    'wizard.prefsBudgetTitle': 'Preferences & Budget',
    'wizard.prefsBudgetSub': 'Select travel style, group size, and estimated cost per person',
    'wizard.whoBudgetLabel': 'Who is traveling & Budget:',
    'wizard.costPerPerson': 'Estimated Cost per Person (₫):',
    'wizard.interestsTitle': 'What are your interests?',
    'wizard.paceDensityTitle': 'Trip pace & daily density',
    'wizard.exploreSpotsBtn': 'Explore Spots →',
    'wizard.exploreSpotsTitle': 'Explore Spots',
    'wizard.stayHeading': 'Where are you staying?',
    'wizard.continueInvites': 'Continue to Invites →',
    'wizard.inviteFriendsTitle': 'Invite Friends',
    'wizard.stayBreakfastQuestionShort': 'Does this stay include daily breakfast?',
    'wizard.roleUser': 'USER (Squad Member)',
    'plan.freeEntry': 'Free',
    'plan.estCost': 'Est.',
    'plan.ownerBadge': 'Owner',
    'plan.userBadge': 'Member (USER)',
    'manage.memberAccessTitle': 'Squad Member (USER)',
    'manage.memberAccessDesc': 'As a USER member, you can view the trip, upload stop photos, add group expenses, and check off packing items assigned to your name.',
    'manage.assignedOnlyHint': 'Only owner or assigned member can tick',
    'flights.exploreVietnam': 'Explore Vietnam',
    'flights.subtitle': 'Smart flight search & best deal comparison',
    'flights.oneWayLower': 'One-way',
    'flights.roundTripLower': 'Round-trip',
    'flights.fromShort': 'FROM',
    'flights.toShort': 'TO',
    'flights.flightCol': 'FLIGHT',
    'flights.classCol': 'CLASS',
    'flights.seatsCol': 'SEATS',
    'flights.fareCol': 'FARE',
    'flights.perPerson': 'per person',
    'flights.travellerOne': '{count} traveller',
    'flights.travellerMany': '{count} travellers',
    'flights.travellersLabel': 'Travellers',
    'flights.edit': 'Edit',
    'flights.collapse': 'Collapse',
    'flights.helperRouteBanner': 'Enter your route to search for best flight deals, or tap a trending route below:',
    'flights.liveNdc': 'LIVE NDC',
    'flights.trendingDealsUpper': 'TRENDING FLIGHT DEALS',
    'flights.savePct': 'SAVE {pct}%',
    'flights.direct': 'Direct',
    'flights.stopsCount': '{count} stop',
    'flights.popularDirectUpper': 'POPULAR DIRECT ROUTES',
    'flights.nonStopUpper': 'NON-STOP',
    'flights.originField': 'From (Origin)',
    'flights.destField': 'To (Destination)',
    'flights.originPlaceholderMob': 'e.g. SGN or Ho Chi Minh (Origin)',
    'flights.destPlaceholderMob': 'e.g. HAN or Hanoi (Destination)',
    'flights.departDateField': 'Departure Date',
    'flights.returnDateField': 'Return Date',
    'flights.departPlaceholderMob': 'e.g. 2026-10-15 (YYYY-MM-DD)',
    'flights.returnPlaceholderMob': 'e.g. Return Date (YYYY-MM-DD)',
    'flights.directPref': 'Direct Preferred',
    'flights.transitPref': 'With Transit',
    'flights.baggagePref': 'Check-in Baggage',
    'flights.cabinEconomy': 'Economy',
    'flights.cabinPremium': 'Premium Economy',
    'flights.cabinBusiness': 'Business',
    'flights.cabinFirst': 'First Class',
    'flights.filtersTitle': 'Flight Filters',
    'flights.reset': 'Reset',
    'flights.sortByUpper': 'SORT BY',
    'flights.earlyFlight': 'Early Flight',
    'flights.lateFlight': 'Late Flight',
    'flights.applyFilters': 'Apply Filters',
    'flights.baggageServices': 'Baggage & Included Services',
    'flights.sandboxFare': 'Sandbox Fare',
    'flights.bookSandboxTicket': 'Book Sandbox Ticket',
    'flights.selectSeat': 'Cabin Seat Map',
    'flights.seatAvailable': 'Available',
    'flights.seatSelected': 'Selected',
    'flights.seatOccupied': 'Occupied',
    'flights.seatAisle': 'AISLE',
    'flights.selectedSeatLabel': 'Selected Seat:',
    'flights.electronicBoardingPass': 'ELECTRONIC BOARDING PASS',
    'flights.passengerUpper': 'PASSENGER',
    'flights.seatUpper': 'SEAT',
    'flights.cabinClassUpper': 'CABIN CLASS',
    'flights.pnrUpper': 'BOOKING CODE (PNR)',
    'flights.gateUpper': 'GATE',
    'flights.paidUpper': 'PAID',
    'flights.downloadTicket': 'Download Ticket',
    'flights.shareTicket': 'Share Ticket',
    'flights.boardingPassBtn': 'Boarding pass',
    'flights.checkoutTitle': 'Duffel API Sandbox Payment',
    'flights.chooseFare': 'Choose your fare',
    'flights.cabinBag': 'Cabin bag',
    'flights.checkedBag': 'Checked bag',
    'flights.seatChoice': 'Seat choice',
    'flights.skipStep': 'Skip',
    'flights.enterGuestName': 'Enter guest full name',
    'flights.enterEmailAddress': 'Enter email address',
    'flights.enterPhoneNumber': 'Enter phone number',
    'flights.cardNumberPlaceholderHint': 'Card Number (13-19 digits)',
    'flights.mmYyPlaceholder': 'MM/YY',
    'flights.ticketSupportTitle': 'Ticket Support & Refunds',
    'flights.cancelAndRefund': 'Cancel & Refund',
    'flights.changeFlight': 'Change Flight',
    'flights.changeFlightDate': 'Change Flight Date',
    'flights.scheduleChangePending': 'Airline Schedule Change Pending',
    'flights.acceptNewTime': 'Accept New Time',
    'flights.acceptNewSchedule': 'Accept New Schedule',
    'flights.feeFreeRefund': 'Fee-Free Refund',
    'flights.requestFeeFreeRefund': 'Request Fee-Free Refund',
    'flights.refundRule': 'Refund Rule:',
    'flights.changeRule': 'Change Rule:',
    'flights.ruleAllowedBeforeDep': 'Allowed before departure',
    'flights.ruleNotPermitted': 'Not permitted under airline fare rules',
    'flights.ruleSubjectConfirm': 'Subject to airline fare rules / Confirm with Support',
    'flights.bookFlightFor': 'Booking flight for your',
    'hotels.whereToStay': 'Where to stay',
    'hotels.editStaySearch': 'Edit Stay Search',
    'hotels.destinationCity': 'Destination City',
    'hotels.destinationPlaceholder': 'e.g. Da Nang, Tokyo (Destination city)',
    'hotels.webSearchPlaceholder': 'London, Tokyo, Mérida, Vientiane...',
    'hotels.checkInDate': 'Check-in Date',
    'hotels.checkOutDate': 'Check-out Date',
    'hotels.exploreByVibe': 'Explore By Vibe',
    'hotels.featuredCuratedStays': 'Featured Curated Stays',
    'hotels.nearbyStaysPrefix': 'Nearby Stays Around You',
    'hotels.findingStayIn': 'Finding stay in',
    'hotels.squadStayPerks': 'Nomadix Squad Stay Perks',
    'hotels.bookStay': 'Book Stay',
    'hotels.bookNow': 'Book now',
    'hotels.bookNowCap': 'Book Now',
    'hotels.totalSuffix': 'total',
    'hotels.perNightShort': '/ night',
    'hotels.vibeBeachfront': 'Beachfront',
    'hotels.vibeMountain': 'Mountain Escape',
    'hotels.vibeLuxury': '5-Star Luxury',
    'hotels.vibeHeritage': 'Heritage Villa',
    'hotels.vibeGlamping': 'Eco Glamping',
    'hotels.luxuryResortBadge': 'LUXURY RESORT',
    'hotels.confirmedTitle': 'Hotel Booking Confirmed!',
    'hotels.stayVoucherUpper': 'NOMADIX STAY VOUCHER',
    'hotels.checkInUpper': 'CHECK-IN',
    'hotels.checkOutUpper': 'CHECK-OUT',
    'hotels.guestUpper': 'GUEST',
    'hotels.stayUpper': 'STAY',
    'hotels.datesUpper': 'DATES',
    'hotels.hotelVoucher': 'Hotel Voucher',
    'loading.webHeader': 'Nomadix Travel',
    'loading.mobHeader': 'CURATED ITINERARY',
    'loading.pipelineProgress': 'Preparation progress',
    'loading.pipelineProgressUpper': 'PREPARATION PROGRESS',
    'loading.done': 'Done',
    'loading.running': 'In progress',
    'loading.browseHint': 'You can keep browsing. Your itinerary will save when it’s ready.',
    'loading.generatingPlan': 'Preparing itinerary',
    'loading.initialStage': 'Preparing your itinerary for {city}...',
    'loading.stage1Label': 'Choosing standout stops',
    'loading.stage1Desc': 'Selecting well-rated sights, cafés & neighborhood favorites',
    'loading.stage2Label': 'Checking weather & trip budget',
    'loading.stage2Desc': 'Matching forecast windows, sheltered backups & estimated costs',
    'loading.stage3Label': 'Arranging your days',
    'loading.stage3Desc': 'Sequencing opening hours, 3 local meals & balanced daily pacing',
    'loading.stage4Label': 'Arranging routes & timing',
    'loading.stage4Desc': 'Sequencing opening hours, 3 meals & smooth 1-way corridors',
    'loading.stage5Label': 'Adding local travel notes',
    'loading.stage5Desc': 'Finalizing transit tips, essentials & packing reminders',
    'plan.aiReady': 'AI itinerary ready:',
    'plan.viewPlan': 'View Plan',
    'plan.join': 'Join',
    'plan.newAiPlan': 'New AI Plan',
    'plan.joinCodePlaceholder': 'Join code (nx...)',
    'plan.renameTrip': 'Rename trip',
    'plan.deleteTrip': 'Delete trip',
    'plan.leaveTripAction': 'Leave trip',
    'plan.notFound': 'Itinerary not found',
    'plan.backToPlans': 'Back to Plans',
    'plan.backToPlanHub': 'Back to Plan Hub',
    'plan.flightArrival': 'Flight Arrival',
    'plan.flightDeparture': 'Flight Departure',
    'plan.hotelMealSuffix': 'Hotel',
    'plan.bestPrefix': 'Best:',
    'plan.transitPrefix': 'Transit:',
    'plan.budgetAllocation': 'Budget Allocation',
    'plan.toggleStopAria': 'Toggle stop completed',
    'plan.catAttraction': 'Attraction',
    'plan.catFlight': 'Flight',
    'plan.catHotel': 'Hotel',
    'plan.catDining': 'Dining',
    'plan.catAnchor': 'Fixed Anchor',
    'plan.catEssentials': 'Essentials',
    'plan.catTech': 'Tech',
    'plan.catClothing': 'Clothing',
    'plan.catHealth': 'Health',
    'plan.addStopTitle': 'Add Custom Stop',
    'plan.stopNameLabel': 'Place / Activity Name',
    'plan.categoryLabel': 'Category',
    'plan.startTimeLabel': 'Start Time',
    'plan.notesOptional': 'Notes (Optional)',
    'plan.stopNotesPlaceholder': 'Booking ref, entry fee, or insider reminder',
    'plan.stopNameError': 'Enter at least 2 characters for the stop name.',
    'plan.catAttractionOpt': 'Attraction & Sights',
    'plan.catFoodOpt': 'Food & Cafe',
    'plan.catHotelOpt': 'Hotel / Base Hub',
    'plan.catCustomOpt': 'Custom Activity',
    'plan.corridorAlternatives': 'Corridor Alternatives',
    'plan.findingAlternatives': 'Finding nearby alternatives...',
    'plan.noAlternatives': 'No corridor alternatives returned.',
    'plan.replace': 'Replace',
    'plan.crossDaySwap': 'Cross-Day Swap',
    'plan.swapBtn': 'Swap',
    'plan.completedUpper': 'COMPLETED',
    'plan.durationUpper': 'DURATION',
    'plan.spotsUpper': 'SPOTS',
    'plan.squadUpper': 'SQUAD',
    'plan.accessUpper': 'ACCESS',
    'plan.liveUpper': 'LIVE',
    'plan.checkedOffSnap': 'Checked off! Snap a quick memory or skip.',
    'plan.pickHighlight': 'Pick / Highlight:',
    'plan.squadPrivate': 'Squad Private',
    'plan.noCheckinPhotos': 'No check-in photos yet. Tap Add Photo to share one.',
    'plan.quickNoteSquad': 'Quick note for your squad...',
    'plan.getDirectionsUpper': 'GET DIRECTIONS',
    'plan.openAppleMaps': 'Open in Apple Maps',
    'plan.openGoogleMaps': 'Open in Google Maps',
    'plan.sendingJoinReq': 'Sending Join Request...',
    'plan.validatingInvite': 'Validating invite code',
    'plan.waitingApproval': 'Waiting for Owner Approval',
    'plan.backToMyPlans': 'Back to My Plans',
    'plan.privacyTitleUpper': 'TRIP PRIVACY',
    'plan.privacyPrivateLabel': 'Private by Default',
    'plan.privacyPrivateDesc': 'Visible only to you & invited squad members.',
    'plan.privacyRouteOnlyLabel': 'Public Route Only',
    'plan.privacyRouteOnlyDesc': 'Share itinerary structure on Explore; all personal photos stay hidden.',
    'plan.privacyRoutePhotosLabel': 'Public Route + Selected Photos',
    'plan.privacyRoutePhotosDesc': 'Share itinerary & only the photos you explicitly tick below.',
    'plan.allowPoiGrounding': 'Allow Anonymous POI Grounding',
    'plan.allowPoiGroundingDesc': 'Help verify real landmarks for future travelers (zero user ID or EXIF).',
    'plan.shareAnonSpend': 'Share Anonymized Spend Range',
    'plan.shareAnonSpendDesc': 'Show aggregated budget range without receipts or member names.',
    'plan.webRecapLink': 'Interactive Web Recap Link',
    'plan.revoke': 'Revoke',
    'plan.quickBookBookFlight': 'Book Flight',
    'plan.quickBookBookHotel': 'Book Hotel',
    'plan.quickBookTotalEstimate': 'Total Estimate',
    'plan.searchingPlacesMap': 'Searching...',
    'plan.calcRouteMap': 'Calculating route...',
    'plan.add2PlacesMap': 'Add 2+ places to calculate driving route',
    'plan.createNewTrip': 'Create New Trip',
    'plan.renamePlan': 'Rename Plan',
    'plan.createTripBtn': 'Create Trip',
    'plan.saveMemory': 'Save Memory',
    'plan.addMemoryPhotos': 'Add photos for this memory',
    'plan.dayMilestoneUpper': 'DAY MILESTONE ACHIEVED',
    'plan.routeLabel': 'Route',
    'plan.photosLabel': 'Photos',
    'group.title': 'Squad & Shared Ledger',
    'group.membersUpper': 'SQUAD MEMBERS',
    'group.budgetExpensesUpper': 'TRIP BUDGET & EXPENSES',
    'group.totalTripSpend': 'Total Trip Spend',
    'group.includesFlightsStays': 'Includes flights, hotel stays & squad activities',
    'group.youOwe': 'You Owe',
    'group.youAreOwed': 'You Are Owed',
    'group.addPackingPlaceholder': 'Add item to packing list...',
    'expenses.transport': 'Transport',
    'expenses.accommodation': 'Accommodation',
    'expenses.other': 'Other',
    'expenses.food': 'Food',
    'profile.heroSubMob': 'Travel profile, explorer rank & account settings',
    'profile.descPaymentMob': 'Payment Cards & Methods',
    'profile.descAccountMob': 'Personal details, security & password',
    'profile.descPreferencesMob': 'Theme, currency, language & alerts',
    'profile.descTicketsSupportMob': 'Ticket Support & Refunds',
    'profile.descLegalMob': 'Terms of service, GDPR & data rights',
    'profile.editAccountSettings': 'Edit account settings',
    'profile.updatePhoto': 'Update profile photo',
    'profile.removeFromSaved': 'Remove from saved',
    'profile.publicTravelerUpper': 'PUBLIC TRAVELER CARD',
    'profile.travelerProfile': 'Traveler Profile',
    'account.settingsTitle': 'Account Settings',
    'account.profileInfoUpper': 'PROFILE INFORMATION',
    'account.contactDetailsUpper': 'CONTACT DETAILS',
    'account.enterFullName': 'Enter your full name',
    'account.prefsTitle': 'Preferences & Settings',
    'account.notificationsUpper': 'NOTIFICATIONS & ALERTS',
    'account.flightHotelUpdates': 'Flight & hotel updates',
    'account.flightHotelDesc': 'Schedule changes, boarding gates & check-in alerts',
    'account.priceDropAlerts': 'Price drop alerts',
    'account.priceDropDesc': 'Instant notifications for your watched flight routes',
    'account.noSavedCards': 'No Saved Cards',
    'account.addNewCard': 'Add new card',
    'account.cardHolderUpper': 'CARD HOLDER',
    'account.expiresUpper': 'EXPIRES',
    'account.defaultPayment': 'Default payment method',
    'account.cardType': 'Card type',
    'account.myBookingsTitle': 'My Bookings',
    'account.upcoming': 'Upcoming',
    'account.past': 'Past',
    'account.cancelled': 'Cancelled',
    'account.noHotelBookings': 'No Hotel Bookings',
    'account.noFavoritePlaces': 'No Favorite Places Yet',
    'account.useThisPlan': 'Use This Plan',
    'account.legalPrivacyTitle': 'Legal & Privacy',
    'account.termsOfService': 'Terms of Service',
    'account.privacyPolicy': 'Privacy Policy',
    'account.personalData': 'Personal Data',
    'account.downloadData': 'Download Data',
    'account.clearCache': 'Clear Cache',
    'support.title': 'Help & Support',
    'support.aiAssistantTitle': 'Nomadix AI Support Assistant',
    'support.instantBadge': 'INSTANT',
    'support.allTopics': 'All Topics',
    'support.noMatchingGuide': 'No matching guide found',
    'support.tryAnotherKeyword': 'Try another keyword or ask the Nomadix AI Support Assistant above.',
    'support.openNewLiveTicket': 'Open New Live Ticket',
    'support.noLinkedBooking': 'No linked booking (General inquiry)',
    'support.flightBooking': 'Flight Booking',
    'support.hotelBooking': 'Hotel Booking',
    'support.paymentRefundReq': 'Payment / Refund Request',
    'support.aiOfficialDesc': 'Instant 24/7 Official Docs Assistant',
    'support.checkingGuides': 'Checking official Nomadix guides...',
    'support.solved': 'Solved',
    'support.reportPublicPlan': 'Report Public Plan',
    'support.submitReport': 'Submit Report',
    'common.retry': 'Retry',
    'common.notifications': 'Notifications',
    'common.markAllRead': 'Mark all as read',
    'common.noNotifications': 'No notifications yet',
    'common.achievements': 'Achievements',
    'common.achievementsSub': 'Verified explorer milestones',
    'common.noAchievements': 'No achievements unlocked yet',
    'common.culturalBadgesGps': 'Cultural Badges & GPS',
    'common.travelerStatusUpper': 'TRAVELER STATUS',
    'common.culturalGpsSub': 'Cultural Landmarks & GPS Check-in',
    'common.selectCountryCode': 'Select Country Code',
    'common.close': 'Close',
    'common.justNow': 'now',
    'common.payVerifyingVnpay': 'Verifying VNPay Signature...',
    'common.payCheckingHmac': 'Checking HMAC-SHA512 checksum and confirming your transaction receipt.',
    'common.payConfirmed': 'Payment Confirmed!',
    'app.tagline': 'Travel Together. Split Nothing But Joy.',
    'app.privacyFirstPlanner': 'Privacy-First Travel Planner',
    'app.signIn': 'Sign In',
    'app.logOutAction': 'Log out',
    'app.signInAgain': 'Sign In Again',
    'explore.previewRoute': 'Preview Day-by-Day Route',
    'explore.clearSearch': 'Clear search',
    'social.chatsTitle': 'Chats',
    'social.friendsOnlySub': 'Friends-only direct & squad messaging',
    'social.noConversations': 'No conversations yet',
    'social.typing': 'Typing...',
    'social.leaveGroup': 'Leave',
    'auth.day': 'Day',
    'auth.month': 'Month',
    'auth.year': 'Year',
    'auth.autoFill': 'Auto-fill',
    'auth.smsSandboxDefault': 'Default Code (SMS Sandbox): 123456',
    'auth.passwordUpdated': 'Password updated!',
    'auth.redirectingSignIn': 'Redirecting to sign in...',
    'currency.USD': 'US Dollar',
    'currency.VND': 'Vietnamese Dong',
    'currency.EUR': 'Euro',
    'currency.JPY': 'Japanese Yen',
    'currency.GBP': 'British Pound',
    'currency.AUD': 'Australian Dollar',
    'currency.CAD': 'Canadian Dollar',
    'currency.CHF': 'Swiss Franc',
    'currency.SGD': 'Singapore Dollar',
    'currency.THB': 'Thai Baht',
    'currency.KRW': 'South Korean Won',
    'currency.CNY': 'Chinese Yuan',
    'server.unableConnect': 'Unable to connect right now. Please check your internet connection and try again.',
    'server.checking': 'Checking connection...',
    'server.unavailable': 'Connection unavailable',
    'server.retryAria': 'Retry server connection',
    'reg.errNameMin': 'Full name must be at least 2 characters',
    'reg.errEmailValid': 'Please enter a valid email address',
    'reg.errPhoneValid': 'Please enter a valid phone number',
    'reg.errPwLen': 'Password must be at least 8 characters',
    'reg.errPwUpper': 'Password must contain at least 1 uppercase letter',
    'reg.errPwSpecial': 'Password must contain at least 1 special character',
    'reg.errPwConfirmReq': 'Please confirm your password',
    'reg.errPwMismatch': 'Passwords do not match',
    'reg.demoOtpTitle': '📲 Demo OTP Verification',
    'reg.demoOtpMsg': 'Your DEMO verification code is: [ {code} ]\n(Tap the banner to auto-fill)',
    'reg.enterCodeNow': 'Enter code now',
    'reg.errSendOtp': 'Unable to send verification code',
    'reg.errVerifyTitle': 'Verification Error',
    'reg.errInvalidOtp': 'Invalid or expired OTP code',
    'reg.errEmailNotVerified': 'Email has not been verified yet. Please click the verification link in your inbox first.',
    'reg.verifLinkSent': 'Verification Link Sent',
    'reg.verifLinkSentMsg': 'A fresh Firebase verification link has been sent to {email}.',
    'reg.newOtpTitle': '📲 New OTP Code',
    'reg.newOtpMsg': 'New code: [ {code} ]',
    'reg.errResend': 'Failed to resend verification',
    'reg.googleFailed': 'Google Sign-In failed. Please try again.',
    'reg.createNewAccount': 'Create a new account',
    'reg.phonePlaceholder': 'Phone Number (e.g. +84 912 345 678)',
    'reg.emailPlaceholder': 'Enter your email (e.g. alex@example.com)',
    'squadChat.you': 'You',
    'squadChat.memberN': 'Member {num}',
    'squadChat.uploadingPhoto': 'Uploading photo...',
    'squadChat.sharedPhoto': 'Shared a photo',
    'squadChat.gettingGps': 'Getting GPS location...',
    'squadChat.permDenied': 'Location permission denied. Enable Location access to share GPS pins.',
    'squadChat.gpsUnavailable': 'Unable to obtain GPS location. Enable Location Services (or Simulator → Features → Location) and try again.',
    'squadChat.currentGpsPin': 'Current GPS Pin',
    'squadChat.sharedLocation': 'Shared location: {place}',
    'squadChat.gpsShareFailed': 'Unable to share GPS location right now. Please try again.',
    'squadChat.sharedLocationLabel': 'Shared Location',
    'squadChat.membersChannel': '{count} members · Trip-only channel',
    'squadChat.memberSingleChannel': '1 member · Trip-only channel',
    'squadChat.traveler': 'Traveler',
    'squadChat.emptyTitle': 'Start your trip squad chat',
    'squadChat.emptyDesc': 'Share messages, real-time photos, and GPS pins privately with your invited companions.',
    'squadChat.squadMember': 'Squad Member',
    'squadChat.sharedGpsPin': 'Shared GPS Pin',
    'squadChat.openInMaps': 'Open in Maps',
    'squadChat.camera': 'Camera',
    'squadChat.photoLibrary': 'Photo Library',
    'squadChat.sendPhotoAria': 'Send photo to squad chat',
    'squadChat.sendGpsAria': 'Send GPS location to squad chat',
    'squadChat.sendMsgAria': 'Send squad message',
    'dm.now': 'now',
    'dm.minShort': 'm',
    'dm.hrShort': 'h',
    'dm.dayShort': 'd',
    'dm.errMinFriends': 'Select at least 2 friends to create a group chat.',
    'dm.defaultGroupTitle': 'Trip Squad Group',
    'dm.explorer': 'Explorer',
    'dm.sharedMyGps': 'Shared my current GPS location.',
    'dm.currentGpsLoc': 'Current GPS Location',
    'dm.countryDefault': 'Vietnam',
    'dm.backInboxAria': 'Back to conversations',
    'dm.groupMembers': 'Group · {count} members',
    'dm.friendActive': 'Friend · Active now',
    'dm.reportBlockAria': 'Report or block conversation',
    'dm.closeMsgsAria': 'Close messages',
    'dm.startChatWith': 'Start chatting with {title}',
    'dm.emptyChatHint': 'Send a message or share a live GPS pin below.',
    'dm.location': 'Location',
    'dm.gpsPin': 'GPS Pin',
    'dm.failed': '! Failed',
    'dm.sending': 'Sending...',
    'dm.readReceipt': '✓✓ Read',
    'dm.sentReceipt': '✓ Sent',
    'dm.isTypingSuffix': 'is typing...',
    'dm.tapDismiss': '(Tap to dismiss)',
    'dm.writeMsgPlaceholder': 'Write a message...',
    'dm.friendsTab': 'Friends',
    'dm.newGroupTab': '+ New Group',
    'dm.searchConvsPlaceholder': 'Search conversations...',
    'dm.searchTravelersPlaceholder': 'Search travelers or friends...',
    'dm.noConvsHint': 'Connect with travelers in the Friends tab first. Once accepted, tap Chat to start messaging.',
    'dm.startConv': 'Start a conversation',
    'dm.sentPinPreview': 'Sent a location pin.',
    'dm.sentAttachmentPreview': 'Sent an attachment.',
    'dm.convWithAria': 'Conversation with {title}',
    'dm.incomingRequestsUpper': 'INCOMING FRIEND REQUESTS',
    'dm.accept': 'Accept',
    'dm.decline': 'Decline',
    'dm.friendsUpper': 'FRIENDS',
    'dm.noFriendsHint': 'No friends yet. Send a friend request below — once accepted, you can chat anytime.',
    'dm.friendConnected': 'Friend · Connected',
    'dm.chatBtn': 'Chat',
    'dm.removeBtn': 'Remove',
    'dm.sentRequestsUpper': 'SENT REQUESTS',
    'dm.requested': 'Requested',
    'dm.discoverUpper': 'DISCOVER TRAVELERS',
    'dm.noNewTravelers': 'No new travelers found.',
    'dm.tapToConnect': 'Nomadix Traveler · Tap to connect',
    'dm.addFriendBtn': '+ Add Friend',
    'dm.reportBtn': 'Report',
    'dm.groupNameUpper': 'GROUP NAME',
    'dm.groupPlaceholder': 'e.g. Da Nang Summer Crew',
    'dm.selectFriendsUpper': 'SELECT FRIENDS (MIN 2 FRIENDS · {count} SELECTED)',
    'dm.needFriendsForGroup': 'You need at least 2 accepted friends to create a group chat. Add friends in the Friends tab first.',
    'dm.createGroupBtn': 'Create Group Chat ({count} members)',
    'home.reportSentTicket': 'Report sent · Support Ticket {ticket} created.',
    'home.reportSubmittedTeam': 'Report submitted to Trust & Safety team.',
    'home.reportSubmittedTitle': 'Report Submitted',
    'home.reportReceivedMsg': 'We received your report regarding "{title}".',
    'home.publicTrip': 'Public Trip',
    'home.reportFailed': 'Could not submit report right now. Please try again.',
    'home.forkedToast': 'Forked into a Private trip & remixed with Multi-Agent AI!',
    'home.savedPlacesCount': 'saved places',
    'home.verifiedTraveler': 'Verified Nomadix Traveler',
    'home.noviceExplorer': 'Novice Explorer',
    'home.viewProfileAria': 'View {name} profile',
    'home.sharedTrip': 'Shared Trip',
    'home.explorer': 'Explorer',
    'home.unlikeBlueprintAria': 'Unlike blueprint',
    'home.likeBlueprintAria': 'Like blueprint',
    'home.unsaveBlueprintAria': 'Remove saved blueprint',
    'home.saveBlueprintAria': 'Save blueprint',
    'home.reportItemAria': 'Report {title}',
    'home.locationFallback': 'Location',
    'home.verifiedSpend': 'Verified Spend',
    'home.flexibleBudget': 'Flexible Budget',
    'home.forksLabel': 'forks',
    'home.anonRef': 'Anonymized ref',
    'home.hideRoutePreview': 'Hide Route Preview',
    'home.routeSkeletonReady': 'Route skeleton ready to remix with Multi-Agent AI.',
    'home.useThisPlanAria': 'Use this plan {title}',
    'home.preparingPlan': 'Preparing your plan...',
    'home.recentUpper': 'RECENT',
    'home.defaultExpeditionTitle': 'Danang Expedition 2026',
    'home.destinationsLabel': 'destinations',
    'home.travelersLabel': 'travelers',
    'home.featuredUpper': 'FEATURED EXPEDITION',
    'home.planThisTripBtn': '+ Plan This Trip',
    'home.featuredTripTitle': 'Da Nang & Hoi An 2026',
    'home.planned': 'Planned',
    'home.archived': 'Archived',
    'home.currencyExchangeUpper': 'CURRENCY EXCHANGE',
    'home.realTimeFx': 'Real-Time FX Rates',
    'home.fromUpper': 'FROM',
    'home.tapHint': '✎ TAP',
    'home.travelRadarUpper': 'TRAVEL RADAR & WEATHER',
    'home.gpsHumidityPrefix': 'GPS Location • Humidity',
    'home.collectionsUpper': 'COLLECTIONS',
    'home.expeditionArchive': 'Expedition Archive',
    'home.oneExplored': '1 Explored',
    'home.exploredItinerary': 'Explored Itinerary',
    'home.selectSourceCurrency': 'Select Source (FROM) Currency',
    'home.selectTargetCurrency': 'Select Target (TO) Currency',
    'home.exchangeFormTitle': 'Currency Exchange Form',
    'home.exchangeFormSub': 'Enter amount & convert in real-time',
    'home.toUpper': 'TO',
    'home.selectSourceLabel': 'Select Source (FROM) Currency:',
    'home.selectTargetLabel': 'Select Target (TO) Currency:',
    'home.enterAmountUpper': 'ENTER AMOUNT ({currency})',
    'home.receiveApproxUpper': 'YOU WILL RECEIVE APPROXIMATELY',
    'home.applyConvertBtn': 'Apply & Convert',
    'settings.followDeviceLanguage': 'Follow Device Language (Auto)',
    'settings.deviceDetectedPrefix': 'Auto-detected from device locale',
    'settings.manualOverrideHint': 'Or switch language manually:',
    'locateModal.checkInsLabel': 'traveler check-ins',
    'locateModal.defaultDesc': 'Verified travel destination indexed across Nomadix Explore & AI Planner. Save it to Favorites to include when generating your next itinerary.',
    'locateModal.worldwideLocation': 'Worldwide Location',
    'locateModal.saveFavAria': 'Save favorite location',
    'locateModal.removeFavAria': 'Remove favorite location',
    'locateModal.travelerRef': 'Traveler Reference',
    'hotels.nearbyDistanceTemplate': '{km} km from your current GPS location',
    'hotels.compareWorldwideSub': 'Compare luxury stays, boutique hotels & resorts worldwide',
    'flights.carrierFallback': 'Carrier',
    'home.paceRelaxedTag': 'Relaxed',
    'home.paceBalancedTag': 'Balanced',
    'home.pacePackedTag': 'Packed',
  },
  vi: {
    'nav.flights': 'Chuyến bay',
    'nav.hotels': 'Khách sạn',
    'nav.explore': 'Khám phá',
    'nav.plan': 'Lịch trình',
    'nav.profile': 'Hồ sơ',
    'explore.eyebrow': 'KHÁM PHÁ TOÀN CẦU',
    'explore.title': 'Khám phá',
    'explore.tab.plans': 'Lịch trình mẫu',
    'explore.tab.locate': 'Địa điểm',
    'explore.searchPlaceholder': 'Tìm lịch trình cộng đồng hoặc thành phố...',
    'explore.locatePlaceholder': 'Tìm điểm tham quan, quán ăn, thắng cảnh...',
    'explore.locateSearchPlaceholder': 'Tìm thành phố hoặc địa điểm trên Locate...',
    'explore.locateFind': 'Tìm kiếm',
    'explore.locateSearching': 'Đang tìm địa điểm trên Locate...',
    'explore.locateEmptyTitle': 'Khám phá địa điểm toàn cầu',
    'explore.locateEmptyDesc': 'Chọn điểm đến ở trên hoặc tìm thành phố bất kỳ để khám phá danh thắng và lưu điểm yêu thích cho chuyến đi.',
    'explore.cat.all': 'Tất cả',
    'explore.cat.landmark': 'Thắng cảnh',
    'explore.cat.food': 'Ẩm thực',
    'explore.cat.nature': 'Thiên nhiên',
    'explore.cat.culture': 'Văn hóa',
    'explore.cat.beach': 'Biển đảo',
    'explore.cat.drinks': 'Đồ uống',
    'explore.cat.museum': 'Bảo tàng',
    'explore.cat.stay': 'Lưu trú',
    'explore.cat.shopping': 'Mua sắm',
    'flights.eyebrow': 'MẠNG LƯỚI SÂN BAY TOÀN CẦU',
    'flights.title': 'Chuyến bay',
    'flights.searchCta': 'Tìm chuyến bay',
    'hotels.eyebrow': 'LƯU TRÚ CHỌN LỌC TOÀN CẦU',
    'hotels.title': 'Khách sạn',
    'hotels.searchCta': 'Tìm khách sạn',
    'plan.eyebrow': 'LỊCH TRÌNH & NHÓM',
    'plan.title': 'Kế hoạch chuyến đi',
    'plan.newTrip': 'Lên kế hoạch mới',
    'plan.readiness.eyebrow': 'CHUẨN BỊ CHUYẾN ĐI',
    'plan.readiness.question': 'Bạn đã đặt vé máy bay hay khách sạn chưa?',
    'plan.readiness.bookFlight': 'Đặt vé nhanh',
    'plan.readiness.bookHotel': 'Đặt khách sạn nhanh',
    'plan.tabs.itinerary': 'Lịch trình',
    'plan.tabs.expenses': 'Chi phí',
    'plan.tabs.chat': 'Trò chuyện',
    'plan.tabs.manage': 'Quản lý',
    'plan.overviewTitle': 'Chi tiết chuyến đi',
    'plan.viewList': 'Danh sách',
    'plan.viewMap': 'Bản đồ',
    'plan.dayLabel': 'Ngày',
    'plan.addStop': 'Thêm điểm',
    'plan.optimizeDay': 'Tối ưu ngày',
    'plan.optimalRoute': 'Hành trình tối ưu',
    'plan.concierge': 'Lưu ý cho chuyến đi',
    'plan.criticVerified': 'AI đã kiểm chứng',
    'plan.stops': 'điểm dừng',
    'plan.scheduledStops': 'điểm dừng dự kiến',
    'plan.days': 'ngày',
    'plan.totalKm': 'km tổng',
    'plan.private': 'Riêng tư',
    'plan.public': 'Công khai',
    'plan.privacyShare': 'Quyền riêng tư',
    'plan.viewOnly': 'Chỉ xem',
    'plan.dayByDay': 'Lịch trình theo ngày',
    'plan.interactiveMap': 'Bản đồ lộ trình',
    'plan.completed': 'Hoàn thành',
    'plan.checkedOff': 'điểm dừng đã hoàn thành',
    'plan.depart': 'Xuất phát',
    'plan.diningStop': 'Ăn uống',
    'plan.directions': 'Chỉ đường',
    'plan.swap': 'Đổi',
    'plan.undo': 'Hoàn tác',
    'plan.routeUpdated': 'Đã cập nhật & tối ưu lộ trình.',
    'plan.addPhoto': 'Thêm ảnh',
    'plan.details': 'Chi tiết',
    'plan.statusReady': 'Sẵn sàng',
    'plan.statusLive': 'ĐANG ĐI',
    'plan.statusDraft': 'Bản nháp',
    'explore.allPaces': 'Tất cả nhịp độ',
    'explore.paceRelaxed': 'Thong thả (2-3/ngày)',
    'explore.paceBalanced': 'Cân bằng (3-4/ngày)',
    'explore.pacePacked': 'Dày đặc (5-6/ngày)',
    'explore.allCities': 'Tất cả thành phố',
    'explore.noPublicTrips': 'Chưa có lịch trình công khai',
    'explore.noPublicTripsDesc': 'Mỗi chuyến đi mặc định là Riêng tư. Mở chuyến đi trong mục Lịch trình, chọn Quyền riêng tư và bật chia sẻ.',
    'explore.openMyTrips': 'Mở chuyến đi của tôi',
    'explore.loadingTrips': 'Đang tải hành trình...',
    'explore.searchCityPlanPlaceholder': 'Tìm thành phố, lịch trình hoặc email chính xác...',
    'meal.breakfast': 'Bữa sáng',
    'meal.lunch': 'Bữa trưa',
    'meal.dinner': 'Bữa tối',
    'quickbook.eyebrow': 'ĐẶT NHANH TRONG KẾ HOẠCH',
    'quickbook.confirmFlight': 'Xác nhận vé & gắn vào lịch trình',
    'quickbook.confirmHotel': 'Xác nhận lưu trú & gắn vào lịch trình',
    'profile.eyebrow': 'TÀI KHOẢN & TÙY CHỌN',
    'profile.title': 'Hồ sơ',
    'settings.appearance': 'GIAO DIỆN & CHỦ ĐỀ',
    'settings.lightMode': 'Chế độ sáng',
    'settings.darkMode': 'Chế độ tối',
    'settings.currency': 'ĐƠN VỊ TIỀN TỆ HIỂN THỊ',
    'settings.language': 'NGÔN NGỮ ỨNG DỤNG',
    'settings.logout': 'Đăng xuất',
    'flights.bookingEyebrow': 'ĐẶT CHỖ',
    'flights.findTitle': 'Tìm chuyến bay',
    'flights.oneWay': 'Một chiều',
    'flights.roundTrip': 'Khứ hồi',
    'flights.fromOrigin': 'Từ (Sân bay đi)',
    'flights.toDest': 'Đến (Sân bay đến)',
    'flights.originPlaceholder': 'Thành phố hoặc IATA (VD: Zurich, ZRH, SGN)',
    'flights.destPlaceholder': 'Thành phố hoặc IATA (VD: Đà Nẵng, DAD, NRT)',
    'flights.swapAria': 'Đổi điểm đi và điểm đến',
    'flights.depart': 'Ngày đi',
    'flights.return': 'Ngày về',
    'flights.passengers': 'Hành khách',
    'flights.cabin': 'Hạng ghế',
    'flights.searching': 'Đang tìm...',
    'flights.allStops': 'Tất cả',
    'flights.directOnly': 'Bay thẳng',
    'flights.oneStop': '1 điểm dừng',
    'flights.sortLabel': 'Sắp xếp:',
    'flights.cheapest': 'Rẻ nhất',
    'flights.fastest': 'Nhanh nhất',
    'flights.available': 'Chuyến bay khả dụng',
    'flights.resultsCount': 'kết quả',
    'flights.noMatch': 'Không tìm thấy chuyến bay phù hợp',
    'flights.resetFilters': 'Đặt lại bộ lọc',
    'flights.trendingTitle': 'Ưu đãi vé bay nổi bật',
    'flights.trendingSub': 'Giá tốt nhất trực tiếp · chạm thẻ để tìm ngay',
    'flights.lowestFare': 'GIÁ TỐT NHẤT',
    'flights.searchDeals': 'Tìm ưu đãi',
    'flights.popularTitle': 'Tuyến bay thẳng phổ biến',
    'flights.popularSub': 'Đường bay thẳng nhanh nhất với vé sẵn sàng',
    'flights.returnToPlan': 'Quay lại Lịch trình',
    'flights.attachReturnPlan': 'Gắn vé & Quay lại Lịch trình',
    'flights.viewMyTickets': 'Xem vé của tôi',
    'flights.done': 'Xong',
    'flights.ticketIssued': 'Đã phát hành Vé điện tử & Thẻ lên máy bay!',
    'flights.stepFare': '1. Hạng vé',
    'flights.stepPassenger': '2. Hành khách',
    'flights.stepSeat': '3. Chọn ghế A321',
    'flights.stepPayment': '4. Thanh toán',
    'flights.back': 'Quay lại',
    'flights.continue': 'Tiếp tục',
    'flights.confirmIssue': 'Xác nhận & Xuất vé',
    'flights.proceedVnpay': 'Thanh toán VNPay',
    'flights.authorizing': 'Đang xác thực...',
    'wizard.eyebrow': 'Trợ lý AI 5 bước · Toàn cầu',
    'wizard.title': 'Xây dựng lịch trình AI đa tác nhân',
    'wizard.createTripTitle': 'Tạo lịch trình',
    'wizard.whereHeading': 'Bạn muốn đi đâu?',
    'wizard.whereShort': 'Bạn muốn đi đâu?',
    'wizard.whenShort': 'Khi nào?',
    'wizard.guestNotice': 'Chế độ Khách chỉ xem được lịch trình. Đăng nhập để tạo và lưu kế hoạch AI.',
    'wizard.stepDest': '1. Điểm đến',
    'wizard.stepStay': '2. Lưu trú',
    'wizard.stepPace': '3. Nhịp độ & Nhóm',
    'wizard.stepSpots': '4. Địa điểm',
    'wizard.stepLaunch': '5. Khởi tạo',
    'wizard.destLabel': 'Thành phố điểm đến (135.000+ thành phố)',
    'wizard.searchCityPlaceholder': 'Tìm bất kỳ thành phố nào (Đà Nẵng, Hà Nội, Tokyo, Paris...)',
    'wizard.searchCityMobilePlaceholder': 'Tìm kiếm điểm đến toàn cầu...',
    'wizard.allCountries': 'Tất cả quốc gia',
    'wizard.selectCountry': 'Chọn quốc gia',
    'wizard.startDate': 'Ngày khởi hành',
    'wizard.durationDays': 'Số ngày đi',
    'wizard.howManyDays': 'Đi bao nhiêu ngày?',
    'wizard.customTitle': 'Tên chuyến đi tùy chọn',
    'wizard.customTitlePlaceholder': 'VD: Phượt Hà Nội 2027',
    'wizard.trendingWorld': 'Điểm đến nổi bật toàn cầu',
    'wizard.trending': 'Xu hướng',
    'wizard.oneTapSelect': 'Chạm để chọn',
    'wizard.savedFromExplore': 'Đã lưu từ Khám phá',
    'wizard.stayBreakfastQuestion': 'Khách sạn có hỗ trợ ăn sáng không?',
    'wizard.stayBreakfastDesc': 'Đảm bảo đủ 3 bữa/ngày — dùng bữa sáng tại khách sạn hoặc quán địa phương.',
    'wizard.breakfastYes': 'Có, ăn sáng tại khách sạn',
    'wizard.breakfastNo': 'Không, gợi ý quán ăn sáng',
    'wizard.travelStyle': 'Hình thức đi',
    'wizard.solo': 'Đi một mình',
    'wizard.group': 'Đi theo nhóm',
    'wizard.budgetPerPerson': 'Ngân sách / Người',
    'wizard.tripPace': 'Nhịp độ chuyến đi',
    'wizard.vibesLabel': 'Sở thích & Phong cách',
    'wizard.travelers': 'Số khách',
    'wizard.anchorsLabel': 'Lịch trình cố định (tùy chọn)',
    'wizard.anchorsPlaceholder': 'VD: Nhận phòng 14:00, Cầu Rồng 20:00',
    'wizard.constraintsLabel': 'Yêu cầu đặc biệt (ăn uống, di chuyển)',
    'wizard.constraintsPlaceholder': 'VD: Ăn chay, không hải sản, tránh bậc thang dốc',
    'wizard.spotsHint': 'Chạm địa điểm nổi bật để ghim vào lịch trình',
    'wizard.discoveringPlaces': 'Đang tìm địa điểm thực tế...',
    'wizard.boardingHeader': 'THẺ HÀNH TRÌNH AI · NOMADIX',
    'wizard.coPlannerRole': 'Vai trò thành viên nhóm',
    'wizard.roleEditor': 'Biên tập',
    'wizard.roleViewer': 'Chỉ xem',
    'wizard.back': 'Quay lại',
    'wizard.cancel': 'Hủy',
    'wizard.nextStep': 'Bước tiếp theo',
    'wizard.generateCta': 'Tạo lịch trình với 5 AI',
    'expenses.totalSquadSpend': 'Tổng chi tiêu nhóm',
    'expenses.exportCsv': 'Xuất CSV',
    'expenses.exportReport': 'Xuất báo cáo',
    'expenses.addExpense': 'Thêm chi phí',
    'expenses.greedyTitle': 'Kế hoạch thanh toán tối ưu (Ít giao dịch)',
    'expenses.allSettled': 'Tất cả công nợ nhóm đã cân bằng!',
    'expenses.settle': 'Thanh toán',
    'expenses.ledger': 'Sổ cái chi tiêu',
    'expenses.noBills': 'Chưa có khoản chi chung nào.',
    'expenses.logBill': 'Ghi khoản chi chung',
    'expenses.splitEqual': 'Chia đều',
    'expenses.splitExact': 'Theo số tiền',
    'expenses.splitItemized': 'Theo món',
    'expenses.description': 'Mô tả',
    'expenses.category': 'Hạng mục',
    'expenses.paidBy': 'Người trả',
    'expenses.totalAmount': 'Tổng số tiền',
    'expenses.attachReceipt': 'Đính kèm ảnh hóa đơn',
    'expenses.receiptAttached': 'Đã đính kèm hóa đơn ✓',
    'expenses.saveExpense': 'Lưu chi phí',
    'expenses.saving': 'Đang lưu...',
    'expenses.addLineItem': '+ Thêm dòng món',
    'chat.title': 'Nhóm chat riêng tư',
    'chat.subtitle': 'Phòng chat mã hóa dành riêng cho thành viên · Socket.IO thời gian thực',
    'chat.squadOnly': 'Chỉ nội bộ nhóm',
    'chat.emptySubtitle': 'Bắt đầu trao đổi điểm hẹn, ảnh và vị trí GPS với nhóm.',
    'chat.composerPlaceholder': 'Nhắn tin cho nhóm...',
    'chat.send': 'Gửi',
    'chat.camera': 'Máy ảnh',
    'chat.photoLibrary': 'Thư viện ảnh',
    'manage.pendingTitle': 'Yêu cầu tham gia chờ duyệt',
    'manage.pendingDesc': 'Thành viên tham gia qua Liên kết hoặc Mã mời chờ bạn phê duyệt.',
    'manage.approve': 'Duyệt',
    'manage.reject': 'Từ chối',
    'manage.viewOnlyTitle': 'Quyền Chỉ Xem',
    'manage.viewOnlyDesc': 'Nhờ chủ chuyến đi chuyển quyền Biên tập để chỉnh sửa hành lý hoặc chi phí.',
    'manage.inviteCodeLabel': 'Mã mời tham gia',
    'manage.shareLink': 'Liên kết chia sẻ',
    'manage.copiedLink': 'Đã sao chép',
    'manage.inviteByEmail': 'Mời bằng Email chính xác',
    'manage.inviteEmailPlaceholder': 'Nhập email đã đăng ký...',
    'manage.inviteBtn': 'Gửi mời',
    'manage.squadMembers': 'Thành viên nhóm',
    'manage.kick': 'Xóa khỏi nhóm',
    'manage.tripManagement': 'Quản lý chuyến đi',
    'manage.deletePlan': 'Xóa kế hoạch',
    'manage.leaveTrip': 'Rời chuyến đi',
    'manage.packingChecklist': 'Danh sách hành lý chung',
    'manage.packingPlaceholder': 'Thêm đồ dùng, giấy tờ, trang phục...',
    'manage.assignTo': 'Phân công cho:',
    'manage.add': 'Thêm',
    'manage.emptyPacking': 'Chưa có món đồ nào trong danh sách hành lý.',
    'manage.cancel': 'Hủy',
    'stopModal.hours': 'Giờ mở cửa:',
    'stopModal.pick': 'Món / Điểm nổi bật:',
    'stopModal.insiderTip': 'Mẹo bản địa:',
    'stopModal.rainyBackup': 'Phương án dự phòng trời mưa:',
    'stopModal.captionPlaceholder': 'Chú thích kỷ niệm (tùy chọn)...',
    'stopModal.uploading': 'Đang tải ảnh lên...',
    'stopModal.markDone': 'Đánh dấu xong',
    'stopModal.squadPhotos': 'Ảnh check-in của nhóm',
    'stopModal.noPhotos': 'Chưa có ảnh nhóm nào tại điểm dừng này.',
    'locateModal.cardPrefix': 'Thẻ địa điểm',
    'locateModal.detailsTitle': 'Chi tiết địa điểm',
    'locateModal.loadingPhotos': 'Đang tải ảnh cộng đồng & Locate...',
    'locateModal.favorite': 'Yêu thích',
    'locateModal.saved': 'Đã lưu',
    'locateModal.communityPhoto': 'Ảnh cộng đồng',
    'locateModal.locatePhoto': 'Ảnh Locate',
    'locateModal.noPhotos': 'Chưa có ảnh cho địa điểm này',
    'locateModal.localHighlights': 'ĐIỂM NỔI BẬT ĐỊA PHƯƠNG',
    'auth.heroLine1': 'Du lịch cùng nhau.',
    'auth.heroLine2': 'Không lo tính toán',
    'auth.heroLine3': 'chỉ trọn niềm vui.',
    'auth.heroSub': 'Vé bay, lưu trú, lịch trình nhóm & chia chi phí thông minh.',
    'auth.emailLabel': 'Địa chỉ Email',
    'auth.emailPlaceholder': 'Nhập email của bạn (VD: traveler@example.com)',
    'auth.passwordLabel': 'Mật khẩu',
    'auth.passwordPlaceholder': 'Nhập mật khẩu (VD: ••••••••)',
    'auth.forgotPassword': 'Quên mật khẩu?',
    'auth.loginBtn': 'Đăng nhập',
    'auth.loggingIn': 'Đang đăng nhập...',
    'auth.orContinue': 'hoặc tiếp tục với',
    'auth.googleContinue': 'Tiếp tục với Google',
    'auth.guestContinue': 'Tiếp tục với vai trò Khách',
    'auth.noAccount': 'Chưa có tài khoản?',
    'auth.signUp': 'Đăng ký',
    'auth.createAccountLabel': 'Tạo tài khoản',
    'auth.regHero1': 'Tham gia cùng nhóm.',
    'auth.regHero2': 'Chia sẻ hành trình.',
    'auth.regHeroSub': 'Tạo tài khoản để lên kế hoạch và chia chi phí dễ dàng.',
    'auth.fullName': 'Họ và tên',
    'auth.fullNamePlaceholder': 'Họ và tên (VD: Nguyễn Văn An)',
    'auth.dob': 'Ngày sinh',
    'auth.phoneNumber': 'Số điện thoại',
    'auth.confirmPassword': 'Xác nhận mật khẩu',
    'auth.confirmPlaceholder': 'Nhập lại mật khẩu',
    'auth.haveAccount': 'Đã có tài khoản?',
    'auth.backToSignIn': 'Quay lại Đăng nhập',
    'auth.backToLogin': 'Quay lại Đăng nhập',
    'auth.forgotTitle': 'Quên mật khẩu',
    'auth.sendCode': 'Gửi mã xác minh',
    'auth.verifyCode': 'Xác minh mã OTP',
    'auth.updatePassword': 'Cập nhật mật khẩu',
    'auth.newPassword': 'Mật khẩu mới',
    'auth.saveNewPassword': 'Lưu mật khẩu mới',
    'auth.googleFailed': 'Đăng nhập Google thất bại',
    'auth.completingGoogle': 'Đang hoàn tất đăng nhập Google...',
    'auth.returningApp': 'Đang quay lại Nomadix...',
    'auth.openApp': 'Mở ứng dụng Nomadix',
    'otp.resendCode': 'Gửi lại mã',
    'otp.resendLink': 'Gửi lại liên kết',
    'otp.confirm': 'Xác nhận',
    'otp.cancel': 'Hủy',
    'profile.statTrips': 'Chuyến đi',
    'profile.shortEyebrow': 'TÀI KHOẢN',
    'profile.statCheckins': 'Check-in',
    'profile.statBadges': 'Huy hiệu',
    'profile.groupServices': 'DỊCH VỤ & ĐẶT CHỖ',
    'profile.groupPayment': 'THANH TOÁN & TÀI CHÍNH',
    'profile.groupSystem': 'HỆ THỐNG & HỖ TRỢ',
    'profile.menuTickets': 'Vé của tôi',
    'profile.menuBookings': 'Đặt phòng của tôi',
    'profile.menuSaved': 'Đã lưu & Yêu thích',
    'profile.menuPayments': 'Phương thức thanh toán',
    'profile.menuAccount': 'Cài đặt tài khoản',
    'profile.menuPreferences': 'Tùy chọn & Cài đặt',
    'profile.menuHelp': 'Trợ giúp & Hỗ trợ',
    'profile.menuLegal': 'Pháp lý & Quyền riêng tư',
    'manage.deleteConfirmPrefix': 'Xóa',
    'manage.deleteConfirmDesc': 'Thao tác này sẽ xóa vĩnh viễn lịch trình và không thể khôi phục.',
    'manage.deleteMemberDesc': 'Xóa vĩnh viễn lịch trình này và thu hồi quyền truy cập của cả nhóm.',
    'manage.leaveTripDesc': 'Rời khỏi chuyến đi chia sẻ cùng nhóm này.',
    'flights.autoSynced': 'Tự động đồng bộ từ hồ sơ Nomadix',
    'flights.passportName': 'Họ tên (trên Hộ chiếu)',
    'flights.ticketEmail': 'Email nhận vé điện tử',
    'flights.savedCardStripe': 'Thẻ đã lưu / Stripe',
    'flights.addPaymentCard': 'Thêm thẻ thanh toán',
    'flights.cardNumberPlaceholder': 'Số thẻ (VD: 4242 4242 4242 4242)',
    'flights.cardHolderPlaceholder': 'Tên chủ thẻ',
    'flights.cardExpiryPlaceholder': 'Hết hạn (MM/YY)',
    'flights.saveCard': 'Lưu thẻ',
    'flights.vnpayTitle': 'Cổng thanh toán bảo mật VNPay Sandbox',
    'flights.vnpayDesc': 'Hỗ trợ thẻ ATM/NAPAS nội địa (NCB test), Visa, Mastercard, JCB & VNPAY-QR. Hệ thống tự động quay lại Nomadix sau khi xác nhận.',
    'flights.totalDue': 'Tổng thanh toán',
    'flights.totalLabel': 'Tổng cộng',
    'auth.pwRuleLen': 'Ít nhất 8 ký tự',
    'auth.pwRuleUpper': 'Ít nhất 1 chữ in hoa',
    'auth.pwRuleSpecial': 'Ít nhất 1 ký tự đặc biệt',
    'auth.backToDetails': 'Quay lại thông tin',
    'auth.firebaseSentTitle': 'Đã gửi liên kết xác minh Firebase',
    'auth.iveVerifiedEmail': 'Tôi đã xác minh Email',
    'auth.resendVerificationLink': 'Gửi lại liên kết xác minh',
    'auth.verifyCreateBtn': 'Xác minh & Tạo tài khoản',
    'otp.verifyEmailTitle': 'Xác minh Email của bạn',
    'otp.accountVerifyTitle': 'Xác minh tài khoản',
    'otp.firebaseSub': 'Chúng tôi đã gửi liên kết xác minh Firebase tới:',
    'otp.codeSub': 'Mã xác minh 6 chữ số đã được gửi tới:',
    'otp.firebaseStep1': '1. Mở hộp thư đến (hoặc Spam) và chạm vào liên kết xác minh Firebase.',
    'otp.firebaseStep2': '2. Quay lại Nomadix và chạm "Tôi đã xác minh Email" bên dưới.',
    'wizard.prefsBudgetTitle': 'Sở thích & Ngân sách',
    'wizard.prefsBudgetSub': 'Chọn hình thức đi, số người và ngân sách dự kiến mỗi người',
    'wizard.whoBudgetLabel': 'Thành phần đi & Ngân sách:',
    'wizard.costPerPerson': 'Chi phí dự kiến / người (₫):',
    'wizard.interestsTitle': 'Sở thích của bạn là gì?',
    'wizard.paceDensityTitle': 'Nhịp độ & mật độ mỗi ngày',
    'wizard.exploreSpotsBtn': 'Khám phá địa điểm →',
    'wizard.exploreSpotsTitle': 'Khám phá địa điểm',
    'wizard.stayHeading': 'Bạn lưu trú ở đâu?',
    'wizard.continueInvites': 'Tiếp tục mời nhóm →',
    'wizard.inviteFriendsTitle': 'Mời bạn đồng hành',
    'wizard.stayBreakfastQuestionShort': 'Nơi lưu trú có hỗ trợ ăn sáng không?',
    'wizard.roleUser': 'USER (Thành viên)',
    'plan.freeEntry': 'Miễn phí',
    'plan.estCost': 'Tham khảo',
    'plan.ownerBadge': 'Chủ kế hoạch',
    'plan.userBadge': 'Thành viên (USER)',
    'manage.memberAccessTitle': 'Thành viên nhóm (USER)',
    'manage.memberAccessDesc': 'Với quyền USER, bạn có thể xem lịch trình, thêm ảnh địa điểm, ghi chi phí nhóm và tick hoàn thành đồ được gán tên mình.',
    'manage.assignedOnlyHint': 'Chỉ chủ kế hoạch hoặc người được gán mới được tick',
    'flights.exploreVietnam': 'KHÁM PHÁ VIỆT NAM',
    'flights.subtitle': 'Tìm chuyến bay thông minh & so sánh giá tốt nhất',
    'flights.oneWayLower': 'Một chiều',
    'flights.roundTripLower': 'Khứ hồi',
    'flights.fromShort': 'TỪ',
    'flights.toShort': 'ĐẾN',
    'flights.flightCol': 'CHUYẾN BAY',
    'flights.classCol': 'HẠNG VÉ',
    'flights.seatsCol': 'GHẾ TRỐNG',
    'flights.fareCol': 'GIÁ VÉ',
    'flights.perPerson': 'mỗi người',
    'flights.travellerOne': '{count} hành khách',
    'flights.travellerMany': '{count} hành khách',
    'flights.travellersLabel': 'Hành khách',
    'flights.edit': 'Sửa',
    'flights.collapse': 'Thu gọn',
    'flights.helperRouteBanner': 'Nhập chặng bay để săn giá tốt nhất hoặc chạm tuyến nổi bật bên dưới:',
    'flights.liveNdc': 'DỮ LIỆU TRỰC TIẾP',
    'flights.trendingDealsUpper': 'ƯU ĐÃI CHUYẾN BAY NỔI BẬT',
    'flights.savePct': 'GIẢM {pct}%',
    'flights.direct': 'Bay thẳng',
    'flights.stopsCount': '{count} điểm dừng',
    'flights.popularDirectUpper': 'TUYẾN BAY THẲNG PHỔ BIẾN',
    'flights.nonStopUpper': 'BAY THẲNG',
    'flights.originField': 'Từ (Điểm đi)',
    'flights.destField': 'Đến (Điểm đến)',
    'flights.originPlaceholderMob': 'VD: SGN hoặc TP.HCM',
    'flights.destPlaceholderMob': 'VD: HAN hoặc Hà Nội',
    'flights.departDateField': 'Ngày đi',
    'flights.returnDateField': 'Ngày về',
    'flights.departPlaceholderMob': 'VD: 2026-10-15',
    'flights.returnPlaceholderMob': 'VD: 2026-10-20',
    'flights.directPref': 'Ưu tiên bay thẳng',
    'flights.transitPref': 'Có quá cảnh',
    'flights.baggagePref': 'Hành lý ký gửi',
    'flights.cabinEconomy': 'Phổ thông',
    'flights.cabinPremium': 'Phổ thông đặc biệt',
    'flights.cabinBusiness': 'Thương gia',
    'flights.cabinFirst': 'Hạng nhất',
    'flights.filtersTitle': 'Bộ lọc chuyến bay',
    'flights.reset': 'Đặt lại',
    'flights.sortByUpper': 'SẮP XẾP THEO',
    'flights.earlyFlight': 'Bay sớm',
    'flights.lateFlight': 'Bay muộn',
    'flights.applyFilters': 'Áp dụng bộ lọc',
    'flights.baggageServices': 'Hành lý & dịch vụ đi kèm',
    'flights.sandboxFare': 'Giá vé trải nghiệm',
    'flights.bookSandboxTicket': 'Đặt vé ngay',
    'flights.selectSeat': 'Sơ đồ ghế khoang bay',
    'flights.seatAvailable': 'Còn trống',
    'flights.seatSelected': 'Đang chọn',
    'flights.seatOccupied': 'Đã đặt',
    'flights.seatAisle': 'LỐI ĐI',
    'flights.selectedSeatLabel': 'Ghế đã chọn:',
    'flights.electronicBoardingPass': 'THẺ LÊN MÁY BAY ĐIỆN TỬ',
    'flights.passengerUpper': 'HÀNH KHÁCH',
    'flights.seatUpper': 'GHẾ',
    'flights.cabinClassUpper': 'HẠNG VÉ',
    'flights.pnrUpper': 'MÃ ĐẶT CHỖ (PNR)',
    'flights.gateUpper': 'CỬA RA TÀU BAY',
    'flights.paidUpper': 'ĐÃ THANH TOÁN',
    'flights.downloadTicket': 'Tải vé về máy',
    'flights.shareTicket': 'Chia sẻ vé',
    'flights.boardingPassBtn': 'Thẻ lên máy bay',
    'flights.checkoutTitle': 'Thanh toán vé máy bay',
    'flights.chooseFare': 'Chọn hạng giá vé',
    'flights.cabinBag': 'Hành lý xách tay',
    'flights.checkedBag': 'Hành lý ký gửi',
    'flights.seatChoice': 'Chọn chỗ ngồi',
    'flights.skipStep': 'Bỏ qua',
    'flights.enterGuestName': 'Nhập họ tên hành khách',
    'flights.enterEmailAddress': 'Nhập địa chỉ email',
    'flights.enterPhoneNumber': 'Nhập số điện thoại',
    'flights.cardNumberPlaceholderHint': 'Số thẻ (13–19 chữ số)',
    'flights.mmYyPlaceholder': 'MM/YY',
    'flights.ticketSupportTitle': 'Hỗ trợ vé & hoàn hủy',
    'flights.cancelAndRefund': 'Hủy vé & hoàn tiền',
    'flights.changeFlight': 'Đổi chuyến bay',
    'flights.changeFlightDate': 'Đổi ngày bay',
    'flights.scheduleChangePending': 'Hãng hàng không thay đổi giờ bay',
    'flights.acceptNewTime': 'Chấp nhận giờ mới',
    'flights.acceptNewSchedule': 'Xác nhận lịch mới',
    'flights.feeFreeRefund': 'Hoàn tiền miễn phí',
    'flights.requestFeeFreeRefund': 'Yêu cầu hoàn vé miễn phí',
    'flights.refundRule': 'Điều kiện hoàn vé:',
    'flights.changeRule': 'Điều kiện đổi vé:',
    'flights.ruleAllowedBeforeDep': 'Được phép trước giờ khởi hành',
    'flights.ruleNotPermitted': 'Không hỗ trợ theo điều kiện hạng vé',
    'flights.ruleSubjectConfirm': 'Theo quy định hãng bay / Xác nhận với Hỗ trợ',
    'flights.bookFlightFor': 'Đặt vé máy bay cho chuyến',
    'hotels.whereToStay': 'Bạn muốn lưu trú ở đâu',
    'hotels.editStaySearch': 'Sửa tìm kiếm phòng',
    'hotels.destinationCity': 'Thành phố điểm đến',
    'hotels.destinationPlaceholder': 'VD: Đà Nẵng, Tokyo, Hà Nội...',
    'hotels.webSearchPlaceholder': 'Hà Nội, Đà Nẵng, Tokyo, Viêng Chăn...',
    'hotels.checkInDate': 'Ngày nhận phòng',
    'hotels.checkOutDate': 'Ngày trả phòng',
    'hotels.exploreByVibe': 'Khám phá theo phong cách',
    'hotels.featuredCuratedStays': 'Điểm lưu trú nổi bật',
    'hotels.nearbyStaysPrefix': 'Khách sạn gần vị trí của bạn',
    'hotels.findingStayIn': 'Tìm chỗ ở tại',
    'hotels.squadStayPerks': 'Ưu đãi lưu trú nhóm Nomadix',
    'hotels.bookStay': 'Đặt phòng',
    'hotels.bookNow': 'Đặt ngay',
    'hotels.bookNowCap': 'Đặt ngay',
    'hotels.totalSuffix': 'tổng cộng',
    'hotels.perNightShort': '/ đêm',
    'hotels.vibeBeachfront': 'Ven biển',
    'hotels.vibeMountain': 'Nghỉ dưỡng núi',
    'hotels.vibeLuxury': 'Sang trọng 5 sao',
    'hotels.vibeHeritage': 'Biệt thự di sản',
    'hotels.vibeGlamping': 'Cắm trại sinh thái',
    'hotels.luxuryResortBadge': 'KHU NGHỈ DƯỠNG CAO CẤP',
    'hotels.confirmedTitle': 'Đặt phòng thành công!',
    'hotels.stayVoucherUpper': 'PHIẾU XÁC NHẬN LƯU TRÚ NOMADIX',
    'hotels.checkInUpper': 'NHẬN PHÒNG',
    'hotels.checkOutUpper': 'TRẢ PHÒNG',
    'hotels.guestUpper': 'KHÁCH HÀNG',
    'hotels.stayUpper': 'LƯU TRÚ',
    'hotels.datesUpper': 'NGÀY Ở',
    'hotels.hotelVoucher': 'Phiếu đặt phòng',
    'loading.webHeader': 'Nomadix Travel',
    'loading.mobHeader': 'THIẾT KẾ LỊCH TRÌNH',
    'loading.pipelineProgress': 'Tiến độ chuẩn bị',
    'loading.pipelineProgressUpper': 'TIẾN ĐỘ CHUẨN BỊ',
    'loading.done': 'Xong',
    'loading.running': 'Đang thực hiện',
    'loading.browseHint': 'Bạn có thể xem mục khác. Lịch trình sẽ tự lưu khi hoàn tất.',
    'loading.generatingPlan': 'Đang chuẩn bị lịch trình',
    'loading.initialStage': 'Đang chuẩn bị lịch trình cho {city}...',
    'loading.stage1Label': 'Chọn điểm dừng nổi bật',
    'loading.stage1Desc': 'Tìm danh thắng, quán ăn & điểm văn hóa được đánh giá cao',
    'loading.stage2Label': 'Kiểm tra thời tiết & ngân sách',
    'loading.stage2Desc': 'Cân đối dự báo thời tiết, điểm trú mưa & chi phí dự kiến',
    'loading.stage3Label': 'Sắp xếp từng ngày',
    'loading.stage3Desc': 'Sắp xếp giờ tham quan, 3 bữa ăn & nhịp độ từng ngày hợp lý',
    'loading.stage4Label': 'Sắp xếp cung đường & khung giờ',
    'loading.stage4Desc': 'Sắp xếp giờ mở cửa, 3 bữa & tuyến tham quan thuận chiều',
    'loading.stage5Label': 'Hoàn thiện lưu ý chuyến đi',
    'loading.stage5Desc': 'Hoàn tất ghi chú di chuyển, tiền mặt, SIM & hành lý',
    'plan.aiReady': 'Lịch trình AI đã sẵn sàng:',
    'plan.viewPlan': 'Xem lịch trình',
    'plan.join': 'Tham gia',
    'plan.newAiPlan': 'Tạo lịch trình AI',
    'plan.joinCodePlaceholder': 'Mã tham gia (nx...)',
    'plan.renameTrip': 'Đổi tên chuyến đi',
    'plan.deleteTrip': 'Xóa chuyến đi',
    'plan.leaveTripAction': 'Rời chuyến đi',
    'plan.notFound': 'Không tìm thấy lịch trình',
    'plan.backToPlans': 'Quay lại Lịch trình',
    'plan.backToPlanHub': 'Về trang Lịch trình',
    'plan.flightArrival': 'Chuyến bay đến',
    'plan.flightDeparture': 'Chuyến bay đi',
    'plan.hotelMealSuffix': 'Khách sạn',
    'plan.bestPrefix': 'Khung giờ đẹp:',
    'plan.transitPrefix': 'Di chuyển:',
    'plan.budgetAllocation': 'Phân bổ ngân sách',
    'plan.toggleStopAria': 'Đánh dấu hoàn thành điểm dừng',
    'plan.catAttraction': 'Tham quan',
    'plan.catFlight': 'Chuyến bay',
    'plan.catHotel': 'Khách sạn',
    'plan.catDining': 'Ẩm thực',
    'plan.catAnchor': 'Điểm hẹn cố định',
    'plan.catEssentials': 'Thiết yếu',
    'plan.catTech': 'Công nghệ',
    'plan.catClothing': 'Trang phục',
    'plan.catHealth': 'Sức khỏe',
    'plan.addStopTitle': 'Thêm điểm dừng tùy chỉnh',
    'plan.stopNameLabel': 'Tên địa điểm / hoạt động',
    'plan.categoryLabel': 'Phân loại',
    'plan.startTimeLabel': 'Giờ bắt đầu',
    'plan.notesOptional': 'Ghi chú (Không bắt buộc)',
    'plan.stopNotesPlaceholder': 'Mã đặt chỗ, giá vé hoặc lưu ý riêng',
    'plan.stopNameError': 'Vui lòng nhập ít nhất 2 ký tự cho tên điểm dừng.',
    'plan.catAttractionOpt': 'Tham quan & Thắng cảnh',
    'plan.catFoodOpt': 'Ẩm thực & Cà phê',
    'plan.catHotelOpt': 'Khách sạn / Điểm lưu trú',
    'plan.catCustomOpt': 'Hoạt động tự do',
    'plan.corridorAlternatives': 'Điểm thay thế cùng tuyến',
    'plan.findingAlternatives': 'Đang tìm điểm thay thế gần đó...',
    'plan.noAlternatives': 'Chưa có gợi ý thay thế phù hợp trên tuyến này.',
    'plan.replace': 'Thay thế',
    'plan.crossDaySwap': 'Đổi chéo giữa các ngày',
    'plan.swapBtn': 'Hoán đổi',
    'plan.completedUpper': 'HOÀN THÀNH',
    'plan.durationUpper': 'THỜI LƯỢNG',
    'plan.spotsUpper': 'ĐIỂM DỪNG',
    'plan.squadUpper': 'NHÓM',
    'plan.accessUpper': 'QUYỀN',
    'plan.liveUpper': 'TRỰC TUYẾN',
    'plan.checkedOffSnap': 'Đã hoàn thành! Chụp nhanh kỷ niệm hoặc bỏ qua.',
    'plan.pickHighlight': 'Gợi ý nổi bật:',
    'plan.squadPrivate': 'Riêng tư trong nhóm',
    'plan.noCheckinPhotos': 'Chưa có ảnh check-in. Chạm Thêm ảnh để chia sẻ.',
    'plan.quickNoteSquad': 'Ghi chú nhanh cho cả nhóm...',
    'plan.getDirectionsUpper': 'CHỈ ĐƯỜNG',
    'plan.openAppleMaps': 'Mở bằng Apple Maps',
    'plan.openGoogleMaps': 'Mở bằng Google Maps',
    'plan.sendingJoinReq': 'Đang gửi yêu cầu tham gia...',
    'plan.validatingInvite': 'Đang xác thực mã mời',
    'plan.waitingApproval': 'Đang chờ chủ kế hoạch duyệt',
    'plan.backToMyPlans': 'Về Lịch trình của tôi',
    'plan.privacyTitleUpper': 'QUYỀN RIÊNG TƯ CHUYẾN ĐI',
    'plan.privacyPrivateLabel': 'Mặc định riêng tư',
    'plan.privacyPrivateDesc': 'Chỉ hiển thị với bạn và thành viên được mời.',
    'plan.privacyRouteOnlyLabel': 'Chỉ chia sẻ lịch trình',
    'plan.privacyRouteOnlyDesc': 'Chia sẻ cấu trúc lịch trình lên Khám phá; toàn bộ ảnh cá nhân vẫn ẩn.',
    'plan.privacyRoutePhotosLabel': 'Lịch trình + Ảnh đã chọn',
    'plan.privacyRoutePhotosDesc': 'Chia sẻ lịch trình và chỉ những ảnh bạn tích chọn bên dưới.',
    'plan.allowPoiGrounding': 'Cho phép đóng góp địa điểm ẩn danh',
    'plan.allowPoiGroundingDesc': 'Giúp xác thực địa điểm thật cho cộng đồng (không kèm thông tin cá nhân hoặc EXIF).',
    'plan.shareAnonSpend': 'Chia sẻ mức chi phí ẩn danh',
    'plan.shareAnonSpendDesc': 'Chỉ hiển thị khoảng ngân sách tổng hợp, không lộ hóa đơn hay tên thành viên.',
    'plan.webRecapLink': 'Liên kết trang tổng kết Web',
    'plan.revoke': 'Thu hồi',
    'plan.quickBookBookFlight': 'Đặt vé máy bay',
    'plan.quickBookBookHotel': 'Đặt khách sạn',
    'plan.quickBookTotalEstimate': 'Tổng tạm tính',
    'plan.searchingPlacesMap': 'Đang tìm kiếm...',
    'plan.calcRouteMap': 'Đang tính tuyến đường...',
    'plan.add2PlacesMap': 'Thêm từ 2 địa điểm để tính tuyến đường',
    'plan.createNewTrip': 'Tạo chuyến đi mới',
    'plan.renamePlan': 'Đổi tên lịch trình',
    'plan.createTripBtn': 'Tạo chuyến đi',
    'plan.saveMemory': 'Lưu kỷ niệm',
    'plan.addMemoryPhotos': 'Thêm ảnh cho kỷ niệm này',
    'plan.dayMilestoneUpper': 'HOÀN THÀNH CỘT MỐC NGÀY',
    'plan.routeLabel': 'Tuyến đường',
    'plan.photosLabel': 'Hình ảnh',
    'group.title': 'Nhóm & Sổ chi tiêu chung',
    'group.membersUpper': 'THÀNH VIÊN NHÓM',
    'group.budgetExpensesUpper': 'NGÂN SÁCH & CHI PHÍ CHUYẾN ĐI',
    'group.totalTripSpend': 'Tổng chi tiêu chuyến đi',
    'group.includesFlightsStays': 'Bao gồm vé máy bay, khách sạn & hoạt động nhóm',
    'group.youOwe': 'Bạn cần trả',
    'group.youAreOwed': 'Bạn được nhận lại',
    'group.addPackingPlaceholder': 'Thêm món đồ vào danh sách chuẩn bị...',
    'expenses.transport': 'Di chuyển',
    'expenses.accommodation': 'Lưu trú',
    'expenses.other': 'Khác',
    'expenses.food': 'Ăn uống',
    'profile.heroSubMob': 'Hồ sơ du lịch, cấp bậc khám phá & cài đặt tài khoản',
    'profile.descPaymentMob': 'Thẻ & phương thức thanh toán',
    'profile.descAccountMob': 'Thông tin cá nhân, bảo mật & mật khẩu',
    'profile.descPreferencesMob': 'Giao diện, tiền tệ, ngôn ngữ & thông báo',
    'profile.descTicketsSupportMob': 'Hỗ trợ vé & hoàn hủy',
    'profile.descLegalMob': 'Điều khoản dịch vụ, GDPR & quyền riêng tư',
    'profile.editAccountSettings': 'Chỉnh sửa cài đặt tài khoản',
    'profile.updatePhoto': 'Cập nhật ảnh đại diện',
    'profile.removeFromSaved': 'Bỏ khỏi mục đã lưu',
    'profile.publicTravelerUpper': 'THẺ HỒ SƠ CÔNG KHAI',
    'profile.travelerProfile': 'Hồ sơ du khách',
    'account.settingsTitle': 'Cài đặt tài khoản',
    'account.profileInfoUpper': 'THÔNG TIN HỒ SƠ',
    'account.contactDetailsUpper': 'THÔNG TIN LIÊN HỆ',
    'account.enterFullName': 'Nhập họ và tên',
    'account.prefsTitle': 'Tùy chọn & Cài đặt',
    'account.notificationsUpper': 'THÔNG BÁO & CẢNH BÁO',
    'account.flightHotelUpdates': 'Cập nhật chuyến bay & khách sạn',
    'account.flightHotelDesc': 'Đổi giờ bay, cửa ra tàu bay & nhắc nhận phòng',
    'account.priceDropAlerts': 'Cảnh báo giảm giá vé',
    'account.priceDropDesc': 'Thông báo ngay khi chặng bay bạn theo dõi giảm giá',
    'account.noSavedCards': 'Chưa có thẻ đã lưu',
    'account.addNewCard': 'Thêm thẻ mới',
    'account.cardHolderUpper': 'CHỦ THẺ',
    'account.expiresUpper': 'HẾT HẠN',
    'account.defaultPayment': 'Phương thức mặc định',
    'account.cardType': 'Loại thẻ',
    'account.myBookingsTitle': 'Đặt chỗ của tôi',
    'account.upcoming': 'Sắp tới',
    'account.past': 'Đã qua',
    'account.cancelled': 'Đã hủy',
    'account.noHotelBookings': 'Chưa có đặt phòng khách sạn',
    'account.noFavoritePlaces': 'Chưa có địa điểm yêu thích',
    'account.useThisPlan': 'Dùng lịch trình này',
    'account.legalPrivacyTitle': 'Pháp lý & Quyền riêng tư',
    'account.termsOfService': 'Điều khoản dịch vụ',
    'account.privacyPolicy': 'Chính sách bảo mật',
    'account.personalData': 'Dữ liệu cá nhân',
    'account.downloadData': 'Tải dữ liệu',
    'account.clearCache': 'Xóa bộ nhớ đệm',
    'support.title': 'Trợ giúp & Hỗ trợ',
    'support.aiAssistantTitle': 'Trợ lý Hỗ trợ AI Nomadix',
    'support.instantBadge': 'TỨC THÌ',
    'support.allTopics': 'Tất cả chủ đề',
    'support.noMatchingGuide': 'Không tìm thấy hướng dẫn phù hợp',
    'support.tryAnotherKeyword': 'Hãy thử từ khóa khác hoặc hỏi Trợ lý Hỗ trợ AI Nomadix ở trên.',
    'support.openNewLiveTicket': 'Mở yêu cầu hỗ trợ trực tiếp',
    'support.noLinkedBooking': 'Không gắn đặt chỗ (Hỏi chung)',
    'support.flightBooking': 'Đặt vé máy bay',
    'support.hotelBooking': 'Đặt phòng khách sạn',
    'support.paymentRefundReq': 'Thanh toán / Yêu cầu hoàn tiền',
    'support.aiOfficialDesc': 'Trợ lý hướng dẫn chính thức 24/7',
    'support.checkingGuides': 'Đang tra cứu tài liệu hướng dẫn Nomadix...',
    'support.solved': 'Đã giải quyết',
    'support.reportPublicPlan': 'Báo cáo lịch trình công khai',
    'support.submitReport': 'Gửi báo cáo',
    'common.retry': 'Thử lại',
    'common.notifications': 'Thông báo',
    'common.markAllRead': 'Đánh dấu đã đọc tất cả',
    'common.noNotifications': 'Chưa có thông báo nào',
    'common.achievements': 'Thành tựu',
    'common.achievementsSub': 'Các cột mốc khám phá đã xác thực',
    'common.noAchievements': 'Chưa mở khóa thành tựu nào',
    'common.culturalBadgesGps': 'Huy hiệu văn hóa & GPS',
    'common.travelerStatusUpper': 'TRẠNG THÁI DU KHÁCH',
    'common.culturalGpsSub': 'Địa danh văn hóa & Check-in GPS',
    'common.selectCountryCode': 'Chọn mã quốc gia',
    'common.close': 'Đóng',
    'common.justNow': 'vừa xong',
    'common.payVerifyingVnpay': 'Đang xác thực chữ ký VNPay...',
    'common.payCheckingHmac': 'Đang kiểm tra chữ ký HMAC-SHA512 và xác nhận biên lai giao dịch.',
    'common.payConfirmed': 'Thanh toán thành công!',
    'app.tagline': 'Đồng hành mọi chuyến đi. Chia sẻ trọn niềm vui.',
    'app.privacyFirstPlanner': 'Trợ lý lập kế hoạch ưu tiên riêng tư',
    'app.signIn': 'Đăng nhập',
    'app.logOutAction': 'Đăng xuất',
    'app.signInAgain': 'Đăng nhập lại',
    'explore.previewRoute': 'Xem trước lịch trình từng ngày',
    'explore.clearSearch': 'Xóa tìm kiếm',
    'social.chatsTitle': 'Trò chuyện',
    'social.friendsOnlySub': 'Nhắn tin trực tiếp & theo nhóm bạn bè',
    'social.noConversations': 'Chưa có cuộc trò chuyện nào',
    'social.typing': 'Đang nhập...',
    'social.leaveGroup': 'Rời nhóm',
    'auth.day': 'Ngày',
    'auth.month': 'Tháng',
    'auth.year': 'Năm',
    'auth.autoFill': 'Điền nhanh',
    'auth.smsSandboxDefault': 'Mã mặc định (SMS Sandbox): 123456',
    'auth.passwordUpdated': 'Cập nhật mật khẩu thành công!',
    'auth.redirectingSignIn': 'Đang chuyển hướng về trang đăng nhập...',
    'currency.USD': 'Đô la Mỹ',
    'currency.VND': 'Việt Nam Đồng',
    'currency.EUR': 'Euro',
    'currency.JPY': 'Yên Nhật',
    'currency.GBP': 'Bảng Anh',
    'currency.AUD': 'Đô la Úc',
    'currency.CAD': 'Đô la Canada',
    'currency.CHF': 'Franc Thụy Sĩ',
    'currency.SGD': 'Đô la Singapore',
    'currency.THB': 'Baht Thái',
    'currency.KRW': 'Won Hàn Quốc',
    'currency.CNY': 'Nhân dân tệ',
    'server.unableConnect': 'Hiện không thể kết nối. Vui lòng kiểm tra kết nối mạng và thử lại.',
    'server.checking': 'Đang kiểm tra kết nối...',
    'server.unavailable': 'Mất kết nối máy chủ',
    'server.retryAria': 'Thử kết nối lại máy chủ',
    'reg.errNameMin': 'Họ và tên phải có ít nhất 2 ký tự',
    'reg.errEmailValid': 'Vui lòng nhập địa chỉ email hợp lệ',
    'reg.errPhoneValid': 'Vui lòng nhập số điện thoại hợp lệ',
    'reg.errPwLen': 'Mật khẩu phải có ít nhất 8 ký tự',
    'reg.errPwUpper': 'Mật khẩu phải chứa ít nhất 1 chữ cái viết hoa',
    'reg.errPwSpecial': 'Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt',
    'reg.errPwConfirmReq': 'Vui lòng xác nhận mật khẩu',
    'reg.errPwMismatch': 'Mật khẩu xác nhận không khớp',
    'reg.demoOtpTitle': '📲 Xác thực OTP thử nghiệm',
    'reg.demoOtpMsg': 'Mã xác thực THỬ NGHIỆM của bạn là: [ {code} ]\n(Chạm vào thông báo để tự điền)',
    'reg.enterCodeNow': 'Nhập mã ngay',
    'reg.errSendOtp': 'Không thể gửi mã xác thực',
    'reg.errVerifyTitle': 'Lỗi xác thực',
    'reg.errInvalidOtp': 'Mã OTP không đúng hoặc đã hết hạn',
    'reg.errEmailNotVerified': 'Email chưa được xác thực. Vui lòng bấm vào liên kết xác nhận trong hộp thư trước.',
    'reg.verifLinkSent': 'Đã gửi liên kết xác thực',
    'reg.verifLinkSentMsg': 'Liên kết xác thực Firebase mới đã được gửi tới {email}.',
    'reg.newOtpTitle': '📲 Mã OTP mới',
    'reg.newOtpMsg': 'Mã mới: [ {code} ]',
    'reg.errResend': 'Không thể gửi lại mã xác thực',
    'reg.googleFailed': 'Đăng nhập Google thất bại. Vui lòng thử lại.',
    'reg.createNewAccount': 'Tạo tài khoản mới',
    'reg.phonePlaceholder': 'Số điện thoại (VD: +84 912 345 678)',
    'reg.emailPlaceholder': 'Nhập email của bạn (VD: alex@example.com)',
    'squadChat.you': 'Bạn',
    'squadChat.memberN': 'Thành viên {num}',
    'squadChat.uploadingPhoto': 'Đang tải ảnh lên...',
    'squadChat.sharedPhoto': 'Đã chia sẻ một ảnh',
    'squadChat.gettingGps': 'Đang lấy vị trí GPS...',
    'squadChat.permDenied': 'Quyền vị trí bị từ chối. Hãy bật quyền Vị trí để chia sẻ ghim GPS.',
    'squadChat.gpsUnavailable': 'Không thể lấy vị trí GPS. Vui lòng bật Dịch vụ vị trí và thử lại.',
    'squadChat.currentGpsPin': 'Ghim GPS hiện tại',
    'squadChat.sharedLocation': 'Đã chia sẻ vị trí: {place}',
    'squadChat.gpsShareFailed': 'Hiện không thể chia sẻ vị trí GPS. Vui lòng thử lại.',
    'squadChat.sharedLocationLabel': 'Vị trí đã chia sẻ',
    'squadChat.membersChannel': '{count} thành viên · Kênh riêng chuyến đi',
    'squadChat.memberSingleChannel': '1 thành viên · Kênh riêng chuyến đi',
    'squadChat.traveler': 'Du khách',
    'squadChat.emptyTitle': 'Bắt đầu trò chuyện nhóm',
    'squadChat.emptyDesc': 'Nhắn tin, chia sẻ ảnh thực tế và ghim GPS riêng tư với bạn đồng hành.',
    'squadChat.squadMember': 'Thành viên nhóm',
    'squadChat.sharedGpsPin': 'Ghim GPS đã chia sẻ',
    'squadChat.openInMaps': 'Mở trên Bản đồ',
    'squadChat.camera': 'Chụp ảnh',
    'squadChat.photoLibrary': 'Thư viện ảnh',
    'squadChat.sendPhotoAria': 'Gửi ảnh vào trò chuyện nhóm',
    'squadChat.sendGpsAria': 'Gửi vị trí GPS vào trò chuyện nhóm',
    'squadChat.sendMsgAria': 'Gửi tin nhắn nhóm',
    'dm.now': 'vừa xong',
    'dm.minShort': 'ph',
    'dm.hrShort': 'g',
    'dm.dayShort': 'ng',
    'dm.errMinFriends': 'Chọn ít nhất 2 người bạn để tạo nhóm trò chuyện.',
    'dm.defaultGroupTitle': 'Nhóm Du lịch',
    'dm.explorer': 'Thành viên',
    'dm.sharedMyGps': 'Đã chia sẻ vị trí GPS hiện tại của tôi.',
    'dm.currentGpsLoc': 'Vị trí GPS hiện tại',
    'dm.countryDefault': 'Việt Nam',
    'dm.backInboxAria': 'Quay lại hộp thư',
    'dm.groupMembers': 'Nhóm · {count} thành viên',
    'dm.friendActive': 'Bạn bè · Đang hoạt động',
    'dm.reportBlockAria': 'Báo cáo hoặc chặn cuộc trò chuyện',
    'dm.closeMsgsAria': 'Đóng tin nhắn',
    'dm.startChatWith': 'Bắt đầu trò chuyện với {title}',
    'dm.emptyChatHint': 'Gửi tin nhắn hoặc chia sẻ vị trí GPS trực tiếp bên dưới.',
    'dm.location': 'Địa điểm',
    'dm.gpsPin': 'Ghim GPS',
    'dm.failed': '! Gửi lỗi',
    'dm.sending': 'Đang gửi...',
    'dm.readReceipt': '✓✓ Đã xem',
    'dm.sentReceipt': '✓ Đã gửi',
    'dm.isTypingSuffix': 'đang nhập...',
    'dm.tapDismiss': '(Chạm để đóng)',
    'dm.writeMsgPlaceholder': 'Nhập tin nhắn...',
    'dm.friendsTab': 'Bạn bè',
    'dm.newGroupTab': '+ Tạo nhóm',
    'dm.searchConvsPlaceholder': 'Tìm cuộc trò chuyện...',
    'dm.searchTravelersPlaceholder': 'Tìm du khách hoặc bạn bè...',
    'dm.noConvsHint': 'Kết bạn với du khách trong tab Bạn bè trước. Khi được chấp nhận, hãy chạm Trò chuyện để nhắn tin.',
    'dm.startConv': 'Bắt đầu cuộc trò chuyện',
    'dm.sentPinPreview': 'Đã gửi ghim vị trí.',
    'dm.sentAttachmentPreview': 'Đã gửi tệp đính kèm.',
    'dm.convWithAria': 'Cuộc trò chuyện với {title}',
    'dm.incomingRequestsUpper': 'LỜI MỜI KẾT BẠN',
    'dm.accept': 'Chấp nhận',
    'dm.decline': 'Từ chối',
    'dm.friendsUpper': 'BẠN BÈ',
    'dm.noFriendsHint': 'Chưa có bạn bè nào. Gửi lời mời kết bạn bên dưới — sau khi đồng ý, hai bạn có thể nhắn tin bất cứ lúc nào.',
    'dm.friendConnected': 'Bạn bè · Đã kết nối',
    'dm.chatBtn': 'Nhắn tin',
    'dm.removeBtn': 'Xóa bạn',
    'dm.sentRequestsUpper': 'LỜI MỜI ĐÃ GỬI',
    'dm.requested': 'Đã gửi lời mời',
    'dm.discoverUpper': 'KHÁM PHÁ BẠN ĐỒNG HÀNH',
    'dm.noNewTravelers': 'Chưa tìm thấy du khách mới nào.',
    'dm.tapToConnect': 'Du khách Nomadix · Chạm để kết nối',
    'dm.addFriendBtn': '+ Kết bạn',
    'dm.reportBtn': 'Báo cáo',
    'dm.groupNameUpper': 'TÊN NHÓM',
    'dm.groupPlaceholder': 'VD: Nhóm vi vu Đà Nẵng',
    'dm.selectFriendsUpper': 'CHỌN BẠN BÈ (TỐI THIỂU 2 BẠN · ĐÃ CHỌN {count})',
    'dm.needFriendsForGroup': 'Bạn cần ít nhất 2 người bạn đã kết bạn để tạo nhóm. Hãy thêm bạn trong tab Bạn bè trước.',
    'dm.createGroupBtn': 'Tạo nhóm trò chuyện ({count} thành viên)',
    'home.reportSentTicket': 'Đã gửi báo cáo · Đã tạo phiếu hỗ trợ {ticket}.',
    'home.reportSubmittedTeam': 'Đã gửi báo cáo tới đội ngũ An toàn & Tin cậy.',
    'home.reportSubmittedTitle': 'Đã gửi báo cáo',
    'home.reportReceivedMsg': 'Chúng tôi đã tiếp nhận báo cáo của bạn về "{title}".',
    'home.publicTrip': 'Chuyến đi công khai',
    'home.reportFailed': 'Không thể gửi báo cáo lúc này. Vui lòng thử lại.',
    'home.forkedToast': 'Đã sao chép thành chuyến đi Riêng tư & phối lại bằng AI Đa tác tử!',
    'home.savedPlacesCount': 'địa điểm đã lưu',
    'home.verifiedTraveler': 'Du khách Nomadix đã xác minh',
    'home.noviceExplorer': 'Nhà thám hiểm mới',
    'home.viewProfileAria': 'Xem hồ sơ {name}',
    'home.sharedTrip': 'Lịch trình chia sẻ',
    'home.explorer': 'Nhà thám hiểm',
    'home.unlikeBlueprintAria': 'Bỏ thích lịch trình',
    'home.likeBlueprintAria': 'Thích lịch trình',
    'home.unsaveBlueprintAria': 'Bỏ lưu lịch trình',
    'home.saveBlueprintAria': 'Lưu lịch trình',
    'home.reportItemAria': 'Báo cáo {title}',
    'home.locationFallback': 'Địa điểm',
    'home.verifiedSpend': 'Chi tiêu thực tế',
    'home.flexibleBudget': 'Ngân sách linh hoạt',
    'home.forksLabel': 'lượt dùng',
    'home.anonRef': 'Tham khảo ẩn danh',
    'home.hideRoutePreview': 'Ẩn xem trước lộ trình',
    'home.routeSkeletonReady': 'Khung hành trình sẵn sàng phối lại bằng AI Đa tác tử.',
    'home.useThisPlanAria': 'Dùng lịch trình này {title}',
    'home.preparingPlan': 'Đang chuẩn bị lịch trình...',
    'home.recentUpper': 'GẦN ĐÂY',
    'home.defaultExpeditionTitle': 'Khám phá Đà Nẵng 2026',
    'home.destinationsLabel': 'điểm đến',
    'home.travelersLabel': 'thành viên',
    'home.featuredUpper': 'HÀNH TRÌNH NỔI BẬT',
    'home.planThisTripBtn': '+ Lên kế hoạch ngay',
    'home.featuredTripTitle': 'Đà Nẵng & Hội An 2026',
    'home.planned': 'Dự kiến',
    'home.archived': 'Lưu trữ',
    'home.currencyExchangeUpper': 'CHUYỂN ĐỔI TIỀN TỆ',
    'home.realTimeFx': 'Tỷ giá ngoại tệ trực tiếp',
    'home.fromUpper': 'TỪ',
    'home.tapHint': '✎ CHẠM',
    'home.travelRadarUpper': 'RADAR & THỜI TIẾT DU LỊCH',
    'home.gpsHumidityPrefix': 'Vị trí GPS · Độ ẩm',
    'home.collectionsUpper': 'BỘ SƯU TẬP',
    'home.expeditionArchive': 'Lưu trữ hành trình',
    'home.oneExplored': '1 Đã khám phá',
    'home.exploredItinerary': 'Lịch trình đã khám phá',
    'home.selectSourceCurrency': 'Chọn tiền tệ nguồn (TỪ)',
    'home.selectTargetCurrency': 'Chọn tiền tệ đích (SANG)',
    'home.exchangeFormTitle': 'Bảng quy đổi tiền tệ',
    'home.exchangeFormSub': 'Nhập số tiền & quy đổi theo tỷ giá thực',
    'home.toUpper': 'SANG',
    'home.selectSourceLabel': 'Chọn tiền tệ nguồn (TỪ):',
    'home.selectTargetLabel': 'Chọn tiền tệ đích (SANG):',
    'home.enterAmountUpper': 'NHẬP SỐ TIỀN ({currency})',
    'home.receiveApproxUpper': 'BẠN SẼ NHẬN ĐƯỢC KHOẢNG',
    'home.applyConvertBtn': 'Áp dụng & Quy đổi',
    'settings.followDeviceLanguage': 'Theo ngôn ngữ thiết bị (Tự động)',
    'settings.deviceDetectedPrefix': 'Nhận tự động từ ngôn ngữ máy',
    'settings.manualOverrideHint': 'Hoặc chuyển ngôn ngữ thủ công:',
    'locateModal.checkInsLabel': 'lượt check-in',
    'locateModal.defaultDesc': 'Điểm đến du lịch xác thực trên Khám phá & Trình lập lịch trình AI Nomadix. Lưu vào Yêu thích để đưa vào hành trình tiếp theo.',
    'locateModal.worldwideLocation': 'Địa điểm toàn cầu',
    'locateModal.saveFavAria': 'Lưu địa điểm yêu thích',
    'locateModal.removeFavAria': 'Bỏ lưu địa điểm yêu thích',
    'locateModal.travelerRef': 'Ảnh tham khảo',
    'hotels.nearbyDistanceTemplate': 'Cách vị trí GPS hiện tại {km} km',
    'hotels.compareWorldwideSub': 'So sánh khách sạn cao cấp, boutique & resort trên toàn thế giới',
    'flights.carrierFallback': 'Hãng bay',
    'home.paceRelaxedTag': 'Thong thả',
    'home.paceBalancedTag': 'Cân bằng',
    'home.pacePackedTag': 'Nhịp độ cao',
  },
};

export const LANGUAGE_MODE_STORAGE_KEY = 'nomadix_language_mode';

function normalizeLocaleToSupportedLanguage(rawLocale) {
  const clean = String(rawLocale || '').trim();
  if (!clean) return null;
  if (/^vi(?:[-_]|$)/i.test(clean)) return 'vi';
  return 'en';
}

/** Detect mobile OS / runtime locale (`vi` vs `en`) across iOS SettingsManager, Android I18nManager, Expo Localization, and Intl. */
export function detectDeviceLanguage() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const rn = require('react-native');
    const nm = rn?.NativeModules;
    const appleLocale = nm?.SettingsManager?.settings?.AppleLocale;
    const appleLangs = nm?.SettingsManager?.settings?.AppleLanguages;
    const androidLocale = nm?.I18nManager?.localeIdentifier;

    const candidates = [
      appleLocale,
      Array.isArray(appleLangs) ? appleLangs[0] : null,
      androidLocale,
    ];
    for (const candidate of candidates) {
      const parsed = normalizeLocaleToSupportedLanguage(candidate);
      if (parsed) return parsed;
    }
  } catch (_) {}

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const expoLoc = require('expo-localization');
    const locales = typeof expoLoc?.getLocales === 'function' ? expoLoc.getLocales() : [];
    const first = Array.isArray(locales) && locales.length > 0 ? locales[0] : null;
    const expoRaw = first?.languageCode || first?.languageTag || expoLoc?.locale;
    const parsedExpo = normalizeLocaleToSupportedLanguage(expoRaw);
    if (parsedExpo) return parsedExpo;
  } catch (_) {}

  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
      const intlLocale = Intl.DateTimeFormat().resolvedOptions()?.locale;
      const parsedIntl = normalizeLocaleToSupportedLanguage(intlLocale);
      if (parsedIntl) return parsedIntl;
    }
  } catch (_) {}

  return 'en';
}

function getSafeStorage() {
  try {
    if (typeof globalThis?.localStorage !== 'undefined') return globalThis.localStorage;
  } catch (_) {}
  return null;
}

function readInitialLanguageState() {
  const ls = getSafeStorage();
  if (ls) {
    try {
      const savedMode = ls.getItem(LANGUAGE_MODE_STORAGE_KEY);
      const saved = ls.getItem(LANGUAGE_STORAGE_KEY);
      if (savedMode === 'manual' && (saved === 'vi' || saved === 'en')) {
        return { language: saved, languageMode: 'manual' };
      }
    } catch (_) {}
  }
  return {
    language: detectDeviceLanguage(),
    languageMode: 'system',
  };
}

const initialLanguageState = readInitialLanguageState();

export const useLanguageStore = create((set, get) => ({
  language: initialLanguageState.language,
  languageMode: initialLanguageState.languageMode,
  setLanguage: (lang, options = {}) => {
    const clean = lang === 'vi' ? 'vi' : 'en';
    const nextMode = options?.source === 'system' ? 'system' : 'manual';
    const ls = getSafeStorage();
    if (ls) {
      try {
        if (nextMode === 'manual') {
          ls.setItem(LANGUAGE_STORAGE_KEY, clean);
          ls.setItem(LANGUAGE_MODE_STORAGE_KEY, 'manual');
        } else {
          ls.removeItem(LANGUAGE_STORAGE_KEY);
          ls.setItem(LANGUAGE_MODE_STORAGE_KEY, 'system');
        }
      } catch (_) {}
    }
    set({ language: clean, languageMode: nextMode });
  },
  useSystemLanguage: () => {
    const detected = detectDeviceLanguage();
    const ls = getSafeStorage();
    if (ls) {
      try {
        ls.removeItem(LANGUAGE_STORAGE_KEY);
        ls.setItem(LANGUAGE_MODE_STORAGE_KEY, 'system');
      } catch (_) {}
    }
    set({ language: detected, languageMode: 'system' });
    return detected;
  },
  syncWithDeviceLocale: () => {
    if (get().languageMode !== 'system') return get().language;
    const detected = detectDeviceLanguage();
    if (get().language !== detected) {
      set({ language: detected });
    }
    return detected;
  },
}));

function interpolateTemplate(text, vars) {
  if (!vars) return text;
  let out = text;
  for (const [k, v] of Object.entries(vars)) {
    out = out.split(`{${k}}`).join(String(v ?? ''));
  }
  return out;
}

export function translate(key, lang, vars) {
  const active = lang || useLanguageStore.getState().language || 'en';
  const raw = TRANSLATIONS[active]?.[key] || TRANSLATIONS.en[key] || key;
  return interpolateTemplate(raw, vars);
}

const LOCATE_CATEGORY_KEY_MAP = {
  sights: 'explore.cat.landmark',
  sight: 'explore.cat.landmark',
  landmark: 'explore.cat.landmark',
  landmarks: 'explore.cat.landmark',
  attraction: 'explore.cat.landmark',
  attractions: 'explore.cat.landmark',
  sightseeing: 'explore.cat.landmark',
  monument: 'explore.cat.landmark',
  viewpoint: 'explore.cat.landmark',
  food: 'explore.cat.food',
  restaurant: 'explore.cat.food',
  restaurants: 'explore.cat.food',
  dining: 'explore.cat.food',
  street_food: 'explore.cat.food',
  'street food': 'explore.cat.food',
  drinks: 'explore.cat.drinks',
  drink: 'explore.cat.drinks',
  cafe: 'explore.cat.drinks',
  cafes: 'explore.cat.drinks',
  coffee: 'explore.cat.drinks',
  nightlife: 'explore.cat.drinks',
  bar: 'explore.cat.drinks',
  museum: 'explore.cat.museum',
  museums: 'explore.cat.museum',
  gallery: 'explore.cat.museum',
  nature: 'explore.cat.nature',
  park: 'explore.cat.nature',
  parks: 'explore.cat.nature',
  mountain: 'explore.cat.nature',
  waterfall: 'explore.cat.nature',
  island: 'explore.cat.nature',
  culture: 'explore.cat.culture',
  cultural: 'explore.cat.culture',
  heritage: 'explore.cat.culture',
  temple: 'explore.cat.culture',
  pagoda: 'explore.cat.culture',
  historic: 'explore.cat.culture',
  beach: 'explore.cat.beach',
  beaches: 'explore.cat.beach',
  coast: 'explore.cat.beach',
  stay: 'explore.cat.stay',
  hotel: 'explore.cat.stay',
  hotels: 'explore.cat.stay',
  resort: 'explore.cat.stay',
  hostel: 'explore.cat.stay',
  lodging: 'explore.cat.stay',
  shopping: 'explore.cat.shopping',
  market: 'explore.cat.shopping',
  mall: 'explore.cat.shopping',
  boutique: 'explore.cat.shopping',
};

const GENERAL_CATEGORY_MAP = new Map([
  ['attraction', 'plan.catAttraction'],
  ['flight', 'plan.catFlight'],
  ['hotel', 'plan.catHotel'],
  ['stay', 'plan.catHotel'],
  ['dining', 'plan.catDining'],
  ['breakfast', 'meal.breakfast'],
  ['lunch', 'meal.lunch'],
  ['dinner', 'meal.dinner'],
  ['anchor', 'plan.catAnchor'],
  ['essentials', 'plan.catEssentials'],
  ['tech', 'plan.catTech'],
  ['clothing', 'plan.catClothing'],
  ['health', 'plan.catHealth'],
  ['transport', 'expenses.transport'],
  ['accommodation', 'expenses.accommodation'],
  ['other', 'expenses.other'],
]);

const WEATHER_COND_VI_MAP = new Map([
  ['clear sky', 'Trời quang'],
  ['sunny', 'Nắng đẹp'],
  ['few clouds', 'Ít mây'],
  ['scattered clouds', 'Mây rải rác'],
  ['broken clouds', 'Nhiều mây'],
  ['overcast clouds', 'Trời âm u'],
  ['partly cloudy', 'Có mây nhẹ'],
  ['light rain', 'Mưa nhẹ'],
  ['moderate rain', 'Mưa vừa'],
  ['heavy intensity rain', 'Mưa lớn'],
  ['rain', 'Có mưa'],
  ['shower rain', 'Mưa rào'],
  ['thunderstorm', 'Dông bão'],
  ['mist', 'Sương mù nhẹ'],
  ['fog', 'Sương mù'],
]);

const CABIN_KEY_MAP = new Map([
  ['economy', 'flights.cabinEconomy'],
  ['premium economy', 'flights.cabinPremium'],
  ['premium_economy', 'flights.cabinPremium'],
  ['business', 'flights.cabinBusiness'],
  ['first', 'flights.cabinFirst'],
  ['first class', 'flights.cabinFirst'],
]);

/** Resolve any raw Locate category to a localized label without leaking untranslated text. */
export function translateLocateCategory(rawCategory, translateFn = (k) => translate(k)) {
  const rawCat = String(rawCategory || '').trim().toLowerCase();
  const key = Object.prototype.hasOwnProperty.call(LOCATE_CATEGORY_KEY_MAP, rawCat)
    ? LOCATE_CATEGORY_KEY_MAP[rawCat]
    : 'explore.cat.landmark';
  return String(translateFn(key));
}

/** Resolve any itinerary stop / packing / expense category without leaking raw English labels. */
export function translateCategoryBadge(rawCategory, translateFn = (k) => translate(k)) {
  const raw = String(rawCategory || '').trim().toLowerCase();
  const generalKey = GENERAL_CATEGORY_MAP.get(raw);
  if (generalKey) return String(translateFn(generalKey));
  if (Object.prototype.hasOwnProperty.call(LOCATE_CATEGORY_KEY_MAP, raw)) {
    return String(translateFn(LOCATE_CATEGORY_KEY_MAP[raw]));
  }
  return String(translateFn('plan.catAttraction'));
}

/** Translate cabin class strings cleanly into active language. */
export function translateCabinClass(rawCabin, translateFn = (k) => translate(k)) {
  const key = CABIN_KEY_MAP.get(String(rawCabin || '').trim().toLowerCase()) || 'flights.cabinEconomy';
  return String(translateFn(key));
}

/** Parse YYYY-MM-DD as a local calendar date so negative-UTC timezones never shift back a day. */
function parseCalendarSafeDate(dateInput) {
  if (!dateInput) return null;
  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (isoDateOnly) {
      return new Date(Number(isoDateOnly[1]), Number(isoDateOnly[2]) - 1, Number(isoDateOnly[3]));
    }
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Format ISO YYYY-MM-DD / date string cleanly without leaking English weekday/month names in VI mode. */
export function formatLocalizedShortDate(
  dateInput,
  lang = useLanguageStore.getState().language || 'en'
) {
  if (!dateInput) return lang === 'vi' ? 'Chọn ngày' : 'Pick date';
  const d = parseCalendarSafeDate(dateInput);
  if (!d) return String(dateInput);
  if (lang === 'vi') {
    const days = ['CN', 'Th 2', 'Th 3', 'Th 4', 'Th 5', 'Th 6', 'Th 7'];
    return `${days[d.getDay()]}, ${d.getDate()} thg ${d.getMonth() + 1}`;
  }
  const enDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const enMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${enDays[d.getDay()]}, ${d.getDate()} ${enMonths[d.getMonth()]}`;
}

/** Translate flight duration minutes (`1h 20m` vs `1g 20p`). */
export function formatDurationLocalized(
  minutes,
  lang = useLanguageStore.getState().language || 'en'
) {
  const mins = Number(minutes ?? 0);
  const h = Math.floor(mins / 60);
  const m = Math.max(0, Math.round(mins % 60));
  return lang === 'vi' ? `${h}g ${m}p` : `${h}h ${m}m`;
}

/** Translate common weather descriptors into natural Vietnamese when lang === 'vi'. */
export function translateWeatherCondition(
  rawCondition,
  lang = useLanguageStore.getState().language || 'en'
) {
  const clean = String(rawCondition || '').trim();
  if (!clean) return lang === 'vi' ? 'Có mây nhẹ' : 'Partly Cloudy';
  if (lang !== 'vi') return clean;
  const hit = WEATHER_COND_VI_MAP.get(clean.toLowerCase());
  if (hit) return hit;
  if (/rain|shower|storm/i.test(clean)) return 'Có mưa';
  if (/cloud|overcast/i.test(clean)) return 'Nhiều mây';
  if (/sun|clear/i.test(clean)) return 'Nắng đẹp';
  return clean;
}

/** Translate bestTimeToVisit slot keys cleanly in VI mode. */
export function translateBestTimeSlot(
  rawSlot,
  lang = useLanguageStore.getState().language || 'en'
) {
  const clean = String(rawSlot || '').trim();
  if (!clean) return '';
  if (lang !== 'vi') return clean;
  const map = {
    BREAKFAST: 'Bữa sáng',
    MORNING: 'Buổi sáng',
    LUNCH: 'Bữa trưa',
    MIDDAY: 'Giữa trưa',
    AFTERNOON: 'Buổi chiều',
    SUNSET: 'Hoàng hôn',
    SUNRISE: 'Bình minh',
    DINNER: 'Bữa tối',
    EVENING: 'Buổi tối',
    NIGHT: 'Buổi tối muộn',
    ANYTIME: 'Cả ngày',
  };
  return map[clean.toUpperCase()] || clean;
}

/** Translate known backend English API / auth error messages into Vietnamese when lang === 'vi'. */
export function translateServerErrorMessage(
  rawMessage,
  lang = useLanguageStore.getState().language || 'en'
) {
  const msg = String(rawMessage || '').trim();
  if (!msg || lang !== 'vi') return msg;

  const waitMatch = /please wait\s+(\d+)\s*s?\b/i.exec(msg);
  if (waitMatch) {
    return `Vui lòng đợi ${waitMatch[1]} giây trước khi thử lại.`;
  }

  const lower = msg.toLowerCase();
  if (lower.includes('invalid email or password')) {
    return 'Email hoặc mật khẩu không đúng.';
  }
  if (lower.includes('email is already registered') || lower.includes('already exists')) {
    return 'Email này đã được đăng ký.';
  }
  if (lower.includes('invalid email format')) {
    return 'Định dạng email không hợp lệ.';
  }
  if (lower.includes('password must be at least 8')) {
    return 'Mật khẩu phải có ít nhất 8 ký tự.';
  }
  if (lower.includes('email has not been verified')) {
    return 'Email chưa được xác thực. Vui lòng nhấn vào liên kết xác nhận trong hộp thư.';
  }
  if (
    lower.includes('invalid otp') ||
    lower.includes('invalid or expired otp') ||
    lower.includes('otp has expired')
  ) {
    return 'Mã OTP không đúng hoặc đã hết hạn.';
  }
  if (lower.includes('too many') && lower.includes('attempt')) {
    return 'Thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.';
  }
  if (lower.includes('account') && (lower.includes('suspended') || lower.includes('banned'))) {
    return 'Tài khoản hiện đang bị tạm khóa.';
  }
  if (lower.includes('too many ai support requests')) {
    return 'Bạn đã gửi quá nhiều yêu cầu tới Trợ lý AI. Vui lòng đợi 1 phút rồi thử lại.';
  }
  if (lower === 'login failed' || lower.includes('authentication failed')) {
    return 'Đăng nhập thất bại. Vui lòng thử lại.';
  }
  if (lower === 'registration failed') {
    return 'Đăng ký thất bại. Vui lòng thử lại.';
  }
  if (lower === 'google login failed') {
    return 'Đăng nhập Google thất bại. Vui lòng thử lại.';
  }
  if (lower.includes('no account found with this phone')) {
    return 'Không tìm thấy tài khoản nào với số điện thoại này.';
  }
  if (lower.includes('valid phone number')) {
    return 'Vui lòng nhập số điện thoại hợp lệ.';
  }
  if (lower.includes('verification failed')) {
    return 'Xác thực thất bại. Vui lòng kiểm tra lại thông tin.';
  }
  return msg;
}

/** Localize backend-emitted notifications when displaying in Vietnamese UI. */
export function localizeNotificationContent(
  title,
  message,
  lang = useLanguageStore.getState().language || 'en'
) {
  const rawTitle = String(title || '').trim();
  const rawMsg = String(message || '').trim();
  if (lang !== 'vi') return { title: rawTitle, message: rawMsg };

  const statusMap = {
    OPEN: 'ĐANG MỞ',
    IN_PROGRESS: 'ĐANG XỬ LÝ',
    RESOLVED: 'ĐÃ GIẢI QUYẾT',
    CLOSED: 'ĐÃ ĐÓNG',
    APPROVED: 'ĐÃ DUYỆT',
  };

  let outTitle = rawTitle;
  const refundTitleM = /^Refund Approved\s*·\s*(.+)$/i.exec(rawTitle);
  const refundDispatchedTitleM = /^Refund Dispatched\s*·\s*(.+)$/i.exec(rawTitle);
  const rescheduledTitleM = /^Flight Rescheduled\s*·\s*(.+)$/i.exec(rawTitle);
  const airlineChangeTitleM = /^Airline Schedule Change\s*·\s*(.+)$/i.exec(rawTitle);
  const voucherIssuedTitleM = /^Airline Voucher Issued\s*·\s*(.+)$/i.exec(rawTitle);
  const flightCancelledPendingTitleM = /^Flight Cancelled\s*·\s*Refund Pending\s*\((.+?)\)$/i.exec(rawTitle);
  if (refundTitleM) {
    outTitle = `Đã duyệt hoàn tiền · ${refundTitleM[1]}`;
  } else if (refundDispatchedTitleM) {
    outTitle = `Đã chuyển khoản hoàn tiền · ${refundDispatchedTitleM[1]}`;
  } else if (rescheduledTitleM) {
    outTitle = `Đổi lịch chuyến bay · ${rescheduledTitleM[1]}`;
  } else if (airlineChangeTitleM) {
    outTitle = `Hãng bay điều chỉnh lịch · ${airlineChangeTitleM[1]}`;
  } else if (voucherIssuedTitleM) {
    outTitle = `Đã cấp tín dụng hoàn vé · ${voucherIssuedTitleM[1]}`;
  } else if (flightCancelledPendingTitleM) {
    outTitle = `Đã hủy chuyến · Đang chờ hoàn tiền (${flightCancelledPendingTitleM[1]})`;
  } else {
    const ticketTitleM = /^Ticket\s+([A-Z_]+)\s*·\s*(.+)$/i.exec(rawTitle);
    if (ticketTitleM) {
      const st = statusMap[ticketTitleM[1].toUpperCase()] || ticketTitleM[1];
      outTitle = `Phiếu hỗ trợ (${st}) · ${ticketTitleM[2]}`;
    } else if (/^Flight Booking Confirmed$/i.test(rawTitle)) {
      outTitle = 'Đặt vé máy bay thành công';
    } else if (/^Hotel Booking Confirmed$/i.test(rawTitle)) {
      outTitle = 'Đặt phòng khách sạn thành công';
    } else if (/^Booking Confirmed$/i.test(rawTitle)) {
      outTitle = 'Xác nhận đặt chỗ thành công';
    }
  }

  let outMsg = rawMsg;
  const refundMsgM = /^Refund of (.+?)(?: for booking ([^\s]+))? has been approved and dispatched\.?$/i.exec(rawMsg);
  const refundDispatchedMsgM = /^Your refund of (.+?) has been reconciled and sent to your payment method\.?$/i.exec(rawMsg);
  const rescheduledMsgM = /^Your flight ([^\s]+) has been updated \(Revision #(\d+)\)\./i.exec(rawMsg);
  const airlineChangeMsgM = /^The airline updated your flight ([^\s]+)\./i.exec(rawMsg);
  const voucherIssuedMsgM = /^Your flight ([^\s]+) was cancelled and airline credit was issued\.?$/i.exec(rawMsg);
  const cancelRefundMsgM = /^Cancellation confirmed\.\s*Refund of (.+?) is queued for disbursement\.?$/i.exec(rawMsg);
  if (refundMsgM) {
    const amt = /full eligible amount/i.test(refundMsgM[1])
      ? 'toàn bộ số tiền đủ điều kiện'
      : refundMsgM[1];
    const refPart = refundMsgM[2] ? ` cho mã đặt chỗ ${refundMsgM[2]}` : '';
    outMsg = `Khoản hoàn tiền ${amt}${refPart} đã được phê duyệt và chuyển xử lý.`;
  } else if (refundDispatchedMsgM) {
    outMsg = `Khoản hoàn tiền ${refundDispatchedMsgM[1]} đã được đối soát và gửi về phương thức thanh toán của bạn.`;
  } else if (rescheduledMsgM) {
    outMsg = `Chuyến bay ${rescheduledMsgM[1]} của bạn đã được cập nhật (Lần chỉnh sửa #${rescheduledMsgM[2]}). Vui lòng kiểm tra lại hành lý ký gửi và vị trí ghế.`;
  } else if (airlineChangeMsgM) {
    outMsg = `Hãng bay đã thay đổi lịch chuyến bay ${airlineChangeMsgM[1]}. Mở Vé của tôi để xác nhận giờ mới hoặc yêu cầu hoàn tiền miễn phí.`;
  } else if (voucherIssuedMsgM) {
    outMsg = `Chuyến bay ${voucherIssuedMsgM[1]} đã hủy và tín dụng hãng bay đã được cấp.`;
  } else if (cancelRefundMsgM) {
    outMsg = `Xác nhận hủy vé thành công. Khoản hoàn tiền ${cancelRefundMsgM[1]} đang chờ giải ngân.`;
  } else {
    const ticketMsgM = /^Your support ticket "(.+?)" is now ([A-Z_]+)\.?$/i.exec(rawMsg);
    if (ticketMsgM) {
      const st = statusMap[ticketMsgM[2].toUpperCase()] || ticketMsgM[2];
      outMsg = `Yêu cầu hỗ trợ "${ticketMsgM[1]}" của bạn hiện ở trạng thái ${st}.`;
    }
  }

  return { title: outTitle, message: outMsg };
}

const CITY_NAME_LOCALIZATION_MAP = {
  'da nang': { vi: 'Đà Nẵng', en: 'Da Nang' },
  danang: { vi: 'Đà Nẵng', en: 'Da Nang' },
  'đà nẵng': { vi: 'Đà Nẵng', en: 'Da Nang' },
  'hoi an': { vi: 'Hội An', en: 'Hoi An' },
  hoian: { vi: 'Hội An', en: 'Hoi An' },
  'hội an': { vi: 'Hội An', en: 'Hoi An' },
  hanoi: { vi: 'Hà Nội', en: 'Hanoi' },
  'ha noi': { vi: 'Hà Nội', en: 'Hanoi' },
  'hà nội': { vi: 'Hà Nội', en: 'Hanoi' },
  'da lat': { vi: 'Đà Lạt', en: 'Da Lat' },
  dalat: { vi: 'Đà Lạt', en: 'Da Lat' },
  'đà lạt': { vi: 'Đà Lạt', en: 'Da Lat' },
  'ho chi minh': { vi: 'TP. Hồ Chí Minh', en: 'Ho Chi Minh City' },
  'ho chi minh city': { vi: 'TP. Hồ Chí Minh', en: 'Ho Chi Minh City' },
  'tp. ho chi minh': { vi: 'TP. Hồ Chí Minh', en: 'Ho Chi Minh City' },
  'tp. hồ chí minh': { vi: 'TP. Hồ Chí Minh', en: 'Ho Chi Minh City' },
  saigon: { vi: 'TP. Hồ Chí Minh', en: 'Ho Chi Minh City' },
  'sài gòn': { vi: 'TP. Hồ Chí Minh', en: 'Ho Chi Minh City' },
  'phu quoc': { vi: 'Phú Quốc', en: 'Phu Quoc' },
  'phú quốc': { vi: 'Phú Quốc', en: 'Phu Quoc' },
  'nha trang': { vi: 'Nha Trang', en: 'Nha Trang' },
  hue: { vi: 'Huế', en: 'Hue' },
  'huế': { vi: 'Huế', en: 'Hue' },
  sapa: { vi: 'Sa Pa', en: 'Sapa' },
  'sa pa': { vi: 'Sa Pa', en: 'Sapa' },
  'can tho': { vi: 'Cần Thơ', en: 'Can Tho' },
  'cần thơ': { vi: 'Cần Thơ', en: 'Can Tho' },
  'hai phong': { vi: 'Hải Phòng', en: 'Hai Phong' },
  'hải phòng': { vi: 'Hải Phòng', en: 'Hai Phong' },
  vientiane: { vi: 'Viêng Chăn', en: 'Vientiane' },
  'viêng chăn': { vi: 'Viêng Chăn', en: 'Vientiane' },
};

/** Localize known destination/city names cleanly for UI chips, cards & headers while preserving query keys. */
export function localizeCityName(
  city,
  lang = useLanguageStore.getState().language || 'en'
) {
  const clean = String(city || '').trim();
  if (!clean) return '';
  const entry = CITY_NAME_LOCALIZATION_MAP[clean.toLowerCase()];
  if (entry) return lang === 'vi' ? entry.vi : entry.en;
  return clean;
}

const PLACE_NAME_OVERRIDE_MAP = {
  'son tra peninsula (lady buddha)': {
    vi: 'Bán đảo Sơn Trà (Chùa Linh Ứng)',
    en: 'Son Tra Peninsula (Lady Buddha)',
  },
  'ba na hills (golden bridge)': {
    vi: 'Bà Nà Hills (Cầu Vàng)',
    en: 'Ba Na Hills (Golden Bridge)',
  },
  'ba na hills (bà nà hills - cầu vàng)': {
    vi: 'Bà Nà Hills · Cầu Vàng',
    en: 'Ba Na Hills · Golden Bridge',
  },
  'nhà hát trưng vương (theatre)': {
    vi: 'Nhà hát Trưng Vương',
    en: 'Trung Vuong Theatre',
  },
  'cầu thuận phước (suspension bridge)': {
    vi: 'Cầu Thuận Phước',
    en: 'Thuan Phuoc Bridge',
  },
  'cầu sông hàn (swing bridge)': {
    vi: 'Cầu Sông Hàn',
    en: 'Han River Swing Bridge',
  },
  'nhà thờ chính tòa (con gà pink church)': {
    vi: 'Nhà thờ Con Gà',
    en: 'Da Nang Pink Church',
  },
  'chợ cồn (con market food court)': {
    vi: 'Chợ Cồn',
    en: 'Con Market Food Court',
  },
  'cà phê giảng (egg coffee)': {
    vi: 'Cà Phê Giảng',
    en: 'Giang Egg Coffee',
  },
  'cơm chay nàng tấm (vegetarian dining)': {
    vi: 'Cơm Chay Nàng Tấm',
    en: 'Nang Tam Vegetarian Dining',
  },
  'quán ăn ngon (18 phan bội châu)': {
    vi: 'Quán Ăn Ngon (18 Phan Bội Châu)',
    en: 'Quan An Ngon',
  },
  'mót hội an (trà thảo mộc)': {
    vi: 'Mót Hội An (Trà Thảo Mộc)',
    en: 'Mot Hoi An Herbal Tea',
  },
  'eiffel tower (tour eiffel)': {
    vi: 'Tháp Eiffel',
    en: 'Eiffel Tower',
  },
  'louvre museum (musée du louvre)': {
    vi: 'Bảo tàng Louvre',
    en: 'Louvre Museum',
  },
  'that dam (black stupa) & french quarter cafes': {
    vi: 'Tháp Đen That Dam & Phố Cà phê',
    en: 'That Dam (Black Stupa) & French Quarter Cafes',
  },
  'buddha park (xieng khuan)': {
    vi: 'Công viên Tượng Phật (Xieng Khuan)',
    en: 'Buddha Park (Xieng Khuan)',
  },
  'temple of literature (văn miếu)': {
    vi: 'Văn Miếu - Quốc Tử Giám',
    en: 'Temple of Literature',
  },
  'văn miếu - quốc tử giám (temple of literature)': {
    vi: 'Văn Miếu - Quốc Tử Giám',
    en: 'Temple of Literature',
  },
  'hội an ancient town (phố cổ hội an)': {
    vi: 'Phố cổ Hội An',
    en: 'Hoi An Ancient Town',
  },
  'hoi an ancient town (phố cổ hội an)': {
    vi: 'Phố cổ Hội An',
    en: 'Hoi An Ancient Town',
  },
  'di tích nhà tù hỏa lò (hoa lo prison)': {
    vi: 'Di tích Nhà tù Hỏa Lò',
    en: 'Hoa Lo Prison Relic',
  },
  'hoàng thành thăng long (imperial citadel)': {
    vi: 'Hoàng thành Thăng Long',
    en: 'Imperial Citadel of Thang Long',
  },
  'chùa trấn quốc & hồ tây (west lake)': {
    vi: 'Chùa Trấn Quốc & Hồ Tây',
    en: 'Tran Quoc Pagoda & West Lake',
  },
  'phố cổ & phố đi bộ tạ hiện (old quarter)': {
    vi: 'Phố Cổ & Phố Đi Bộ Tạ Hiện',
    en: 'Hanoi Old Quarter & Ta Hien',
  },
};

const EN_LANDMARK_KEYWORD_RE = /\b(ancient town|temple of|citadel|prison|pagoda|beach|bridge|mountains?|peninsula|hills|market|theatre|museum|tower|park|lake|quarter|dining|coffee)\b/i;

function countViDiacritics(str) {
  const matches = String(str || '').match(/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi);
  return matches ? matches.length : 0;
}

/** Split bilingual parenthetical landmark names (`English (Tiếng Việt)`) cleanly for Vietnamese UI without breaking EN landmarks. */
export function localizePlaceName(
  name,
  lang = useLanguageStore.getState().language || 'en'
) {
  const clean = String(name || '').trim();
  if (!clean) return '';
  const override = PLACE_NAME_OVERRIDE_MAP[clean.toLowerCase()];
  if (override) {
    if (lang === 'vi') return override.vi;
    return override.en;
  }

  const parenMatch = /^(.+?)\s*\(([^()]+)\)\s*$/.exec(clean);
  if (parenMatch) {
    const left = parenMatch[1].trim();
    const right = parenMatch[2].trim();
    const leftVi = countViDiacritics(left);
    const rightVi = countViDiacritics(right);
    if (rightVi > 0 && leftVi === 0) {
      return lang === 'vi' ? right : clean;
    }
    if (leftVi > 0 && rightVi === 0) {
      return lang === 'vi' ? left : right;
    }
    if (EN_LANDMARK_KEYWORD_RE.test(left) && !EN_LANDMARK_KEYWORD_RE.test(right)) {
      return lang === 'vi' ? right : clean;
    }
    if (EN_LANDMARK_KEYWORD_RE.test(right) && !EN_LANDMARK_KEYWORD_RE.test(left)) {
      return lang === 'vi' ? left : right;
    }
  }
  return clean;
}

/** Map technical planner progress stage or raw label to calm, human travel copy in VI/EN. */
export function localizePlanningStageLabel(
  rawStage = '',
  rawLabel = '',
  lang = useLanguageStore.getState().language || 'en'
) {
  const s = String(rawStage || '').toUpperCase();
  const l = String(rawLabel || '').trim();
  const isVi = lang === 'vi';

  if (s.includes('COMPLETED') || s.includes('READY')) {
    return isVi ? 'Lịch trình đã sẵn sàng' : 'Your itinerary is ready';
  }
  if (s.includes('CONCIERGE')) {
    return isVi ? 'Đang thêm lưu ý cho chuyến đi' : 'Adding travel notes';
  }
  if (s.includes('ROUTE') || s.includes('CLOCK') || s.includes('GEO')) {
    return isVi ? 'Đang rà lại đường đi và giờ ghé thăm' : 'Checking routes and visiting times';
  }
  if (s.includes('SYNTH') || s.includes('CRITIC') || /critic|auto-repair|rule check/i.test(l)) {
    return isVi ? 'Đang sắp xếp từng ngày' : 'Arranging your days';
  }
  if (s.includes('WEATHER') || s.includes('BUDGET')) {
    return isVi ? 'Đang kiểm tra thời tiết và ngân sách' : 'Checking local weather and budget';
  }
  if (s.includes('SCOUT') || s.includes('DISCOVER')) {
    return isVi ? 'Đang chọn điểm dừng nổi bật' : 'Choosing standout stops';
  }
  if (
    s.includes('QUEUE') ||
    s.includes('INIT') ||
    !l ||
    /agent|multi-agent|critic|pipeline|nomadix ai|initializing|queued|tác nhân|đa tác nhân|quy tắc/i.test(l)
  ) {
    return isVi ? 'Đang chuẩn bị lịch trình' : 'Preparing your itinerary';
  }
  return l;
}

/** Localize auto-generated trip titles (e.g. "Vientiane Expedition" -> "Hành trình Viêng Chăn") while preserving custom titles. */
export function localizeTripTitle(
  rawTitle = '',
  rawCity = '',
  lang = useLanguageStore.getState().language || 'en'
) {
  const title = String(rawTitle || '').trim();
  const fallbackCity = localizeCityName(rawCity || '', lang);
  if (!title) {
    return lang === 'vi'
      ? fallbackCity
        ? `Hành trình ${fallbackCity}`
        : 'Hành trình du lịch'
      : fallbackCity
      ? `${fallbackCity} itinerary`
      : 'Travel itinerary';
  }
  const genMatch = /^(.+?)\s+(?:Expedition|Itinerary|Squad Trip|Planner|Trip)$/i.exec(title);
  if (genMatch && lang === 'vi') {
    const stem = genMatch[1].trim();
    const stemVi = localizeCityName(stem, 'vi');
    const cleanCity = String(rawCity || '').trim().toLowerCase();
    const matchesKnownPlaceOrTripCity =
      stemVi !== stem || (Boolean(cleanCity) && stem.toLowerCase() === cleanCity);
    if (matchesKnownPlaceOrTripCity) {
      return `Hành trình ${stemVi}`;
    }
  }
  return title;
}

/** Compute true total route distance in km from day distances when available, preserving legacy fallback values. */
export function computeTripTotalDistanceKm(trip) {
  const days = Array.isArray(trip?.days) ? trip.days : [];
  let sum = 0;
  let daysWithDist = 0;
  for (const day of days) {
    const raw = Number(day?.distanceKm);
    if (Number.isFinite(raw) && raw >= 0) {
      sum += raw;
      if (raw > 0) daysWithDist += 1;
    }
  }
  const explicitTotal = Number(trip?.totalDistanceKm);
  const declaredDaysCount = Number(trip?.daysCount || 0);
  if (Number.isFinite(explicitTotal) && explicitTotal > 0) {
    if (daysWithDist === 0 || sum <= 0) {
      return Number(explicitTotal.toFixed(1));
    }
    if (
      (declaredDaysCount > days.length && explicitTotal > sum) ||
      (!declaredDaysCount && days.length === 1 && explicitTotal > sum * 1.5)
    ) {
      return Number(explicitTotal.toFixed(1));
    }
  }
  if (daysWithDist > 0) {
    return Number(sum.toFixed(1));
  }
  if (Number.isFinite(explicitTotal) && explicitTotal > 0) {
    return Number(explicitTotal.toFixed(1));
  }
  return 0;
}

/** Localize weather forecast day labels (`Today`, `Tomorrow`) cleanly without embedding literals in JSX screens. */
export function translateWeatherDayLabel(
  dayLabel,
  lang = useLanguageStore.getState().language || 'en'
) {
  const clean = String(dayLabel || '').trim();
  if (!clean || lang !== 'vi') return clean;
  const lower = clean.toLowerCase();
  if (lower === 'today') return 'Hôm nay';
  if (lower === 'tomorrow') return 'Ngày mai';
  return clean;
}

/** Localize blueprint/trip pace codes (`RELAXED`, `BALANCED`, `PACKED`). */
export function localizeTripPace(
  pace,
  lang = useLanguageStore.getState().language || 'en'
) {
  const upper = String(pace || 'BALANCED').trim().toUpperCase();
  if (upper === 'RELAXED') return translate('home.paceRelaxedTag', lang);
  if (upper === 'PACKED') return translate('home.pacePackedTag', lang);
  return translate('home.paceBalancedTag', lang);
}

/** Localize expense breakdown categories (`food`, `transport`, `accommodation`, `activities`, etc.). */
export function localizeExpenseCategory(
  category,
  lang = useLanguageStore.getState().language || 'en'
) {
  const upper = String(category || '').trim().toUpperCase();
  const viMap = {
    FOOD: 'Ăn uống',
    DINING: 'Ăn uống',
    TRANSPORT: 'Di chuyển',
    FLIGHT: 'Vé máy bay',
    ACCOMMODATION: 'Lưu trú',
    STAY: 'Lưu trú',
    HOTEL: 'Khách sạn',
    ACTIVITIES: 'Hoạt động',
    ACTIVITY: 'Hoạt động',
    SIGHTS: 'Tham quan',
    SHOPPING: 'Mua sắm',
    DRINKS: 'Đồ uống',
    OTHER: 'Khác',
    MISC: 'Khác',
  };
  const enMap = {
    FOOD: 'Food',
    DINING: 'Dining',
    TRANSPORT: 'Transport',
    FLIGHT: 'Flights',
    ACCOMMODATION: 'Accommodation',
    STAY: 'Stay',
    HOTEL: 'Hotel',
    ACTIVITIES: 'Activities',
    ACTIVITY: 'Activities',
    SIGHTS: 'Sights',
    SHOPPING: 'Shopping',
    DRINKS: 'Drinks',
    OTHER: 'Other',
    MISC: 'Other',
  };
  if (lang === 'vi') return viMap[upper] || String(category || 'Khác');
  if (enMap[upper]) return enMap[upper];
  const s = String(category || 'Other');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function useT() {
  const language = useLanguageStore((s) => s.language);
  const languageMode = useLanguageStore((s) => s.languageMode);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const useSystemLanguage = useLanguageStore((s) => s.useSystemLanguage);
  const t = (key, vars) => {
    const raw = TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;
    return interpolateTemplate(raw, vars);
  };
  return { t, language, languageMode, setLanguage, useSystemLanguage };
}
