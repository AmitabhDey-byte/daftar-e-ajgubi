"""English written interface; Bengali remains the language of generated speech."""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
strings={
'দপ্তরের পুরোনো নথিপত্র গুছিয়ে রাখার তিনটি উপায় খুঁজে একটি সুপারিশপত্র তৈরি করুন।':"Research three ways to improve the bureau's document management and prepare a recommendation report.",
'দপ্তরের সঙ্গে যোগাযোগ করা যাচ্ছে না।':'The bureau is not answering. Please try again.',
'পুরোনো মহাফেজখানা':'Old Records Archive','কাক্কেশ্বরের হিসাবঘর':"Kakkeshwar's Accounts",'ব্যাকরণ শিংয়ের ঘর':"Byakoron's Chamber",'হিজিবিজবিজের গলি':"Hijibijbij's Side Lane",'বুধোর ভূতনাথ লেন':"Budho's Bhootnath Lane",'উদোর মূল দপ্তর':"Udo's Main Hall",
'বুড়ো চিঠি নিয়ে যাচ্ছেন':'The Old Man is delivering your letter','অধিকর্তা চিঠি পেলেন':'The Director has your letter','টেলিফোনে ডাক পড়েছে':'The team has been summoned','চার কর্মী কাজে নেমেছেন':'The four officers are working','দরবারে ফল পেশ':'Your result is being presented in court','নকল টাকায় হিসাব মিটেছে':'Paid in play money','চিঠি তৈরি':'Letter sealed',
'নেড়া · আপনি':'Nyara · You','কাক্কেশ্বর কুচকুচে':'Kakkeshwar Kuchkuche','প্যাঁচা বিচারপতি':'Owl Judge','অফিসের ভূত':'The Office Ghost','হিজিবিজবিজ':'Hijibijbij','ব্যাকরণ শিং':'Byakoron Singh','বুড়ো':'The Little Old Man','বুধো':'Budho','উদো':'Udo','বেড়াল':'The Cat',
'অধিকর্তার ঘর':"Director's Chamber",'অভ্যর্থনা':'Reception','মূল দপ্তর':'Main Hall','হিসাবঘর':'Accounts','মহাফেজখানা':'Records Archive','বারান্দা':'Corridor','ভূতনাথ লেন':'Bhootnath Lane','পাশের গলি':'Side Lane','চায়ের দোকান':'Tea Stall',
'কথা আসছে…':'One moment…','একটু ভাবছেন…':'Thinking…','বাংলা কণ্ঠ তৈরি হচ্ছে…':'Preparing Bengali speech…','শুনতে স্পর্শ করুন':'Tap to hear','কণ্ঠ তৈরি হয়নি':'Speech could not be generated','কণ্ঠের সংযোগ নেই':'Voice service unavailable',
'দপ্তরের সংযোগ নেই।':'The bureau connection was lost.','চিঠি দেওয়া যায়নি।':'The letter could not be handed over.','হিসাব মেলেনি।':'The receipt could not be issued.','আবার ঝগড়া! একটু তফাতে থাকুন।':'Another argument. Best stand back.','হাওয়ায় কার গলার আওয়াজ…':'Someone is speaking through the fog…',
'বুড়োর সঙ্গে দেখা করে আপনার কাজটি দিন।':'Meet the Old Man and tell him what you need.',
'The Little Old Manর সঙ্গে চলছি':'Following the Old Man','The Little Old Manর সঙ্গে যাই':'Follow the letter',
'বুড়োর সঙ্গে চলছি':'Following the Old Man','বুড়োর সঙ্গে যাই':'Follow the letter','আবার কাজ চালান':'Resume the assignment','কাজ আবার চালানো যায়নি।':'Could not resume this assignment.',
'নথির আলমারি খুলুন':'Open the correspondence wardrobe','র সঙ্গে কথা বলুন':' · Talk',
'দপ্তরের ত্রিমাত্রিক জগৎ':'The 3D bureau','দপ্তর-এ-আজগুবি':'Daftar-e-Ajgubi','কলকাতা · স্থাপিত ১৮৯৭':'CALCUTTA · EST. 1897','এগুলি কেবল খেলার টাকা':'Fictional game currency only','নকল টাকা':'play rupees','কণ্ঠ বন্ধ করুন':'Mute voices','কণ্ঠ চালু করুন':'Enable voices','নেড়া · এই গল্পে আপনি':'NYARA · THAT IS YOU',
'হাঁটুন':'move','দৌড়':'run','ডান বোতাম টেনে চারদিকে দেখুন':'right-drag to look','স্থান বদল':'Locations','১৭ ভূতনাথ লেন · কলকাতা · ১৯২৪':'17 BHOOTNATH LANE · CALCUTTA · 1924','এক চিঠিতে':'One letter.','কত কাণ্ড!':'Endless trouble.',
'আপনি নেড়া। আপনার একটি কাজ আছে।':'You are Nyara. You have a job for the bureau.','বুড়ো চিঠিটা নেবেন, ব্যাকরণ শিং লোক ডাকবেন—':'The Old Man takes your letter. Byakoron calls his officers.','তারপর এই দপ্তর কী করে, নিজেই দেখুন।':'What could possibly go wrong?',
'দপ্তরে ঢুকুন':'Enter the bureau','দপ্তরের দরজা খুলছে…':'Unlocking the bureau…','যাহা অসম্ভব, তাহাই আমাদের দৈনন্দিন কার্য।':'The impossible is our everyday business.','চলতি সংলাপ':'Conversation','AI-এ তৈরি বাংলা সংলাপ':'AI dialogue · Bengali voice','দপ্তরের নির্ধারিত কথা':'Office script · Bengali voice','আবার শুনুন':'Hear again','সংলাপ সরান':'Dismiss dialogue','পরের কথা':'Continue','পাশের জায়গা':'Connected locations','এখান থেকে যাবেন':'FROM HERE','মানচিত্র বন্ধ করুন':'Close locations',
'কাক্কেশ্বরের নথির আলমারি':"Kakkeshwar's correspondence wardrobe",'দপ্তরের দরবার':'THE OFFICE COURT','প্রাপ্তি বিভাগ':'RECEIVING DESK','আপনার কাজের চিঠি':'Your assignment letter','অধিকর্তাকে বলুন':'Speak to the Director','চিঠি, কথা ও কাজের খাতা':'Letters & correspondence','কাজের ফল এসে গেছে':'Your assignment is complete','পাতা বন্ধ করুন':'Close this page',
'শ্রীমান ব্যাকরণ শিং, বি.এ.':'To Byakoron Singh, B.A.','অধিকর্তা, দপ্তর-এ-আজগুবি':'Director, Bureau of Impossible Affairs','মহাশয়, আমার কাজটি হল—':'Sir, I would like you to—','ইতি, নেড়া':'Yours, Nyara','চিঠি গ্রহণ করা হচ্ছে…':'Sealing your letter…','বুড়োর হাতে চিঠি দিন':'Hand the letter to the Old Man','ব্যাকরণ শিংকে কী বলবেন?':'What would you like to ask Byakoron?','কথা পাঠান':'Send message','কাজের চিঠি':'Assignments','অধিকর্তার সঙ্গে কথা':'Director correspondence','নথি':'LETTER','কাজের ফল নামিয়ে নিন':'Download the result','জমা':'RECEIVED','এখনও কোনও কাজের চিঠি জমা পড়েনি।':'No assignments have been filed yet.','অধিকর্তাকে নতুন কথা বলুন':'Write to the Director','যাচাই সম্পন্ন':'QUALITY CHECKED',
'হিসাব মিটেছে। রসিদ আলমারিতে রইল।':'Settled. Your receipt is filed in the wardrobe.','কাজ বুঝে নিন। দপ্তরের ফি মাত্র পাঁচ নকল টাকা।':'Here is your result. The bureau requests five play rupees.','৫ নকল টাকা দিন':'Pay 5 play rupees','ফলাফল নামিয়ে নিন':'Download your result','খেলার টাকা। কোনও আসল লেনদেন হয় না।':'Fictional currency. No real payment.','ঠিক আছে':'Dismiss','বার্তা সরান':'Dismiss message','পুরোনো প্রদর্শনী':'Original prototype',
}
files=[ROOT/'src/bureau/types.ts',ROOT/'src/bureau/Bureau.tsx',ROOT/'src/bureau/useVoice.ts']
for file in files:
    text=file.read_text(encoding='utf-8')
    # Preserve TS quoting when an English replacement includes apostrophes.
    for old,new in sorted(strings.items(),key=lambda item:-len(item[0])):
        if "'" in new:new=new.replace("'",'’')
        text=text.replace(old,new)
    text=text.replace("'bn-IN'","'en-IN'").replace('lang="bn"','lang="en"')
    file.write_text(text,encoding='utf-8')
print('English interface applied. Voice prompts are unchanged.')
