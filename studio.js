(() => {
  const { $, $$, money }=window.Citra, form=$('.booking-form');
  const experiences={'Studio visit':0,'Pottery for two':90,'Styling session':35};
  const now=new Date(), day=now.getDay(), hour=now.getHours(), openDays=[0,4,5,6], isOpen=openDays.includes(day)&&hour>=10&&hour<18;
  $(`.hours-list [data-day="${day}"]`)?.classList.add('today');
  const status=$('.open-status');if(status){if(isOpen){const closing=18-hour<=1?' · closing soon':' · closes at 6pm';status.textContent=`● OPEN`;status.classList.add('open');$('.next-opening').textContent=closing.replace(' · ','');}else{const next=openDays.includes(day)&&hour<10?'today at 10am':'Thursday at 10am';status.textContent=`● CLOSED`;status.classList.add('closed');$('.next-opening').textContent=`Opens ${next}`;}}
  $$('.experience-card').forEach(card=>card.addEventListener('click',()=>{const experience=card.dataset.experience;form.elements.experience.value=experience;form.elements.guests.value=experience==='Pottery for two'?'2':'1';$$('.experience-card').forEach(item=>item.classList.toggle('selected',item===card));updateTotal();$('#booking').scrollIntoView({behavior:'smooth'});}));
  const todayLocal=()=>{const date=new Date();date.setMinutes(date.getMinutes()-date.getTimezoneOffset());return date.toISOString().slice(0,10);};form.elements.date.min=todayLocal();
  function updateTimeOptions(){const selected=form.elements.date.value,isToday=selected===todayLocal();[...form.elements.time.options].forEach(option=>{if(!option.value)return;const [h,m]=option.value.split(':').map(Number);option.disabled=isToday&&(h<now.getHours()||(h===now.getHours()&&m<=now.getMinutes()));});if(form.elements.time.selectedOptions[0]?.disabled)form.elements.time.value='';}
  form.elements.date.addEventListener('change',updateTimeOptions);updateTimeOptions();
  function updateTotal(){const experience=form.elements.experience.value,guests=Number(form.elements.guests.value||0),total=experience==='Pottery for two'?90:(experiences[experience]||0)*guests;$('.booking-total strong').textContent=money(total);}
  form.addEventListener('change',updateTotal);form.elements.guests.addEventListener('input',updateTotal);
  form.elements.message.addEventListener('input',event=>$('.message-count').textContent=`${event.target.value.length} / 300`);
  function validate() {
    const values = Object.fromEntries(new FormData(form).entries());
    const errors = {};
    const name = values.name.trim();
    const email = values.email.trim();
    const phoneDigits = values.phone.replace(/\D/g, '').length;

    if (!name) errors.name = 'Please enter your name.';
    else if (!/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ '\-]{1,}$/.test(name)) errors.name = 'Name looks too short.';

    if (!email) errors.email = 'Please enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "That email address doesn't look right.";

    if (values.phone && (!/^[\d\s()+-]{9,20}$/.test(values.phone.trim()) || phoneDigits < 9 || phoneDigits > 15)) {
      errors.phone = 'Enter a phone number with 9–15 digits.';
    }
    if (!values.experience) errors.experience = 'Please choose an experience.';
    if (!values.guests || Number(values.guests) < 1 || Number(values.guests) > 6) {
      errors.guests = 'Choose between 1 and 6 guests.';
    }
    if (values.experience === 'Pottery for two' && values.guests !== '2') {
      errors.guests = 'Pottery sessions are for exactly 2 people.';
    }

    if (!values.date) {
      errors.date = 'Please choose a date.';
    } else {
      const selected = new Date(`${values.date}T00:00:00`);
      const dayOfWeek = selected.getDay();
      if (![0, 4, 5, 6].includes(dayOfWeek)) {
        errors.date = dayOfWeek === 1
          ? 'We’re closed on Mondays — choose Thu to Sun.'
          : 'Studio bookings are available Thursday to Sunday.';
      } else if (values.date < todayLocal()) {
        errors.date = 'Choose today or a future date.';
      }
    }

    if (!values.time) errors.time = 'Please pick a time.';
    else if (values.date === todayLocal()) {
      const [hour, minute] = values.time.split(':').map(Number);
      if (hour < now.getHours() || (hour === now.getHours() && minute <= now.getMinutes())) {
        errors.time = 'This time has already passed.';
      }
    }

    const sameDay = readBookings().some(item => item.date === values.date);
    if (values.date && !errors.date && sameDay) errors.date = 'You already have a booking on this date.';

    for (const field of ['name', 'email', 'phone', 'experience', 'guests', 'date', 'time']) {
      const control = form.elements[field];
      const message = control.parentElement.querySelector('small');
      control.classList.toggle('invalid', Boolean(errors[field]));
      if (message) message.textContent = errors[field] || '';
    }
    return { errors, values };
  }
  const readBookings=()=>{try{return JSON.parse(localStorage.getItem('citra-bookings'))||[];}catch{return[];}};
  const renderBookings=()=>{const host=$('.booking-list'),bookings=readBookings().sort((a,b)=>a.date.localeCompare(b.date));$('.booking-count').textContent=bookings.length;host.innerHTML=bookings.length?bookings.map(item=>{const date=new Date(`${item.date}T12:00:00`),formatted=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'}).format(date).toUpperCase();return `<article class="booking-entry"><div class="booking-entry-head"><strong>${item.experience}</strong><b>${money(item.total)}</b></div><h3>${formatted}</h3><p>${item.time} · ${item.guests} guest${item.guests==='1'?'':'s'} · ${item.name}</p><button data-cancel="${item.id}">CANCEL BOOKING</button></article>`;}).join(''):'<p class="muted">No bookings yet. Pick an experience to get started.</p>';};
  form.addEventListener('submit',event=>{event.preventDefault();const{errors,values}=validate();if(Object.keys(errors).length){$('.booking-feedback').textContent='';window.Citra.toast('Please fix the highlighted fields');return;}const total=values.experience==='Pottery for two'?90:experiences[values.experience]*Number(values.guests),booking={...values,total,id:`booking-${Date.now()}`};const all=readBookings();all.push(booking);localStorage.setItem('citra-bookings',JSON.stringify(all));renderBookings();form.reset();$('.message-count').textContent='0 / 300';updateTimeOptions();updateTotal();$$('.experience-card').forEach(card=>card.classList.remove('selected'));$('.booking-feedback').textContent='Your visit is saved. We can’t wait to see you!';});
  $('.booking-list').addEventListener('click',event=>{const button=event.target.closest('[data-cancel]');if(!button)return;localStorage.setItem('citra-bookings',JSON.stringify(readBookings().filter(item=>item.id!==button.dataset.cancel)));renderBookings();window.Citra.toast('Booking cancelled');});
  const faq=$$('.faq-item');faq.forEach(item=>item.querySelector('button').addEventListener('click',()=>{const opening=!item.classList.contains('open');faq.forEach(row=>row.classList.remove('open'));if(opening)item.classList.add('open');updateFaqToggle();}));
  function updateFaqToggle(){const allOpen=faq.every(item=>item.classList.contains('open'));$('.faq-toggle').textContent=allOpen?'CLOSE ALL −':'OPEN ALL +';}
  $('.faq-toggle').addEventListener('click',()=>{const shouldOpen=!faq.every(item=>item.classList.contains('open'));faq.forEach(item=>item.classList.toggle('open',shouldOpen));updateFaqToggle();});
  renderBookings();updateTotal();
})();
