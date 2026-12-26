#pragma once
#include "nvs.h"
#include <vector>
#include <string>
#include <cstdio>
#include <cstdlib>
#include <algorithm>
namespace irlearn {
using Frame=std::vector<int32_t>;
static Frame candidate;
static unsigned token=0, slot=0, start=0, last=0;
static std::string phase="idle", mask(64,'0');
static bool loaded=false;
static bool store(unsigned i,Frame &frame,bool write){
  nvs_handle_t h;
  if(nvs_open("room_ir_v1",write?NVS_READWRITE:NVS_READONLY,&h)!=ESP_OK)return false;
  char key[12]; snprintf(key,sizeof(key),"k%u",i);
  size_t bytes=frame.size()*sizeof(int32_t);
  bool ok;
  if(write) ok=nvs_set_blob(h,key,frame.data(),bytes)==ESP_OK && nvs_commit(h)==ESP_OK;
  else {
    ok=nvs_get_blob(h,key,nullptr,&bytes)==ESP_OK && bytes>=44 && bytes<=800 && bytes%4==0;
    if(ok){frame.resize(bytes/4);ok=nvs_get_blob(h,key,frame.data(),&bytes)==ESP_OK;}
  }
  nvs_close(h);return ok;
}
static void mark(unsigned i){
  char &c=mask[i/4];
  int n=c<='9'?c-'0':c-'a'+10;
  c="0123456789abcdef"[n|(1<<(i%4))];
}
static std::string state(){
  return std::to_string(token)+":"+std::to_string(slot)+":"+phase+":"+mask+":"+std::to_string(candidate.size());
}
static bool waiting(){return phase=="listen"||phase=="again"||phase=="mismatch";}
static bool expire(){
  if((waiting() && uint32_t(millis()-start)>=15000) ||
     ((phase=="ready"||phase=="tested") && uint32_t(millis()-start)>120000)){
    candidate.clear();phase="expired";return true;
  }
  return false;
}
static bool receive(Frame f){
  if(expire())return true;
  if(!waiting())return false;
  if(!f.empty()&&f.back()<0)f.pop_back();
  if(f.size()<11||f.size()>199||f.size()%2==0)return false;
  unsigned total=0;
  for(size_t j=0;j<f.size();j++){
    if(f[j]<-15000||f[j]>15000||(j%2?f[j]>=0:f[j]<=0))return false;
    total+=std::abs(f[j]);
  }
  if(total>180000)return false;
  unsigned now=millis();
  if(!candidate.empty()&&unsigned(now-last)<350){last=now;return false;}
  last=now;
  if(candidate.empty()){candidate=f;phase="again";return true;}
  bool match=candidate.size()==f.size();
  for(size_t j=0;match&&j<f.size();j++)
    match=std::abs(f[j]-candidate[j])<=std::max<int32_t>(150,std::abs(candidate[j])/4);
  if(match)phase="ready";
  else {candidate=f;phase="mismatch";}
  return true;
}
template<class TX> static void request(const std::string &x,TX *tx){
  expire();
  char op; unsigned t,i;
  if(sscanf(x.c_str(),"%c:%u:%u",&op,&t,&i)!=3||!t||i>=256)return;
  Frame f;
  if(op=='L'){
    if(!loaded){for(unsigned k=0;k<256;k++)if(store(k,f,false))mark(k);loaded=true;}
    return;
  }
  if(op=='A'){token=t;slot=i;start=millis();candidate.clear();phase="listen";return;}
  if(op=='P'){
    if(waiting()||!store(i,f,false))return;
  }else{
    if(t!=token||i!=slot)return;
    if(op=='C'){phase="idle";candidate.clear();return;}
    if(op=='S'&&phase=="tested"){
      if(store(i,candidate,true)){mark(i);phase="saved";}else phase="full";
      return;
    }
    if(op!='T'||(phase!="ready"&&phase!="tested"))return;
    f=candidate;phase="tested";
  }
  auto call=tx->transmit();
  call.get_data()->set_carrier_frequency(38000);
  call.get_data()->set_data(f);
  call.perform();
}
}
